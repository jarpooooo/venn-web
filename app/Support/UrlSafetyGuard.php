<?php

namespace App\Support;

use App\Exceptions\UnsafeUrl;
use Closure;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/**
 * The only way Venn talks to a user-supplied URL (form validation + checks).
 *
 * - http/https on port 80 or 443 only.
 * - DNS is resolved once; EVERY address (IPv4 and IPv6) must be public.
 * - The request is pinned to the checked IP with CURLOPT_RESOLVE, so curl
 *   never resolves again, while the Host header and TLS SNI keep the real
 *   hostname. A DNS answer that changes in between (rebinding) can't win.
 * - Up to 3 redirects, each one checked and pinned the same way.
 * - 5 s timeout; the body is streamed and never read past MAX_BYTES.
 */
class UrlSafetyGuard
{
    public const PRIVATE_MESSAGE = "Private or local addresses can't be monitored.";

    public const TIMEOUT_SECONDS = 5;

    public const MAX_REDIRECTS = 3;

    public const MAX_BYTES = 1_048_576;

    /** Blocked ranges (private, loopback, link-local, metadata, CGNAT, unspecified). */
    private const BLOCKED = [
        '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16',
        '172.16.0.0/12', '192.168.0.0/16', '192.0.0.0/24', '198.18.0.0/15', '224.0.0.0/3',
        '::/128', '::1/128', 'fc00::/7', 'fe80::/10', 'ff00::/8', '64:ff9b::/96',
    ];

    private static ?Closure $resolver = null;

    /** Tests swap DNS for a fake. Null restores the real resolver. */
    public static function resolveUsing(?Closure $resolver): void
    {
        self::$resolver = $resolver;
    }

    /**
     * Check a URL without sending anything.
     *
     * @return array{ok: bool, host?: string, port?: int, ip?: string, error?: string}
     */
    public static function inspect(string $url): array
    {
        $parts = parse_url($url);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower(trim((string) ($parts['host'] ?? ''), '[]'));

        if (! in_array($scheme, ['http', 'https'], true) || $host === '') {
            return ['ok' => false, 'error' => 'Enter a full URL, like https://example.com.'];
        }

        $port = (int) ($parts['port'] ?? ($scheme === 'https' ? 443 : 80));

        if ($host === 'localhost' || preg_match('/\.(localhost|local|internal)$/', $host)) {
            return ['ok' => false, 'error' => self::PRIVATE_MESSAGE];
        }

        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : self::resolve($host);

        if ($ips === []) {
            return ['ok' => false, 'error' => "That URL didn't respond. Check it and try again."];
        }

        foreach ($ips as $ip) {
            if (! self::isPublic($ip)) {
                return ['ok' => false, 'error' => self::PRIVATE_MESSAGE];
            }
        }

        if (! in_array($port, [80, 443], true)) {
            return ['ok' => false, 'error' => 'Use a URL on port 80 or 443.'];
        }

        return ['ok' => true, 'host' => $host, 'port' => $port, 'ip' => $ips[0]];
    }

    public static function isPublic(string $ip): bool
    {
        if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return false;
        }

        // IPv4-mapped IPv6 (::ffff:127.0.0.1) is judged by its IPv4 part.
        if (preg_match('/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i', $ip, $m)) {
            return self::isPublic($m[1]);
        }

        foreach (self::BLOCKED as $cidr) {
            if (self::inCidr($ip, $cidr)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Guzzle options: pin the checked IP and cap the body size. Never `stream` (forces a handler that rejects cURL options) and no other cURL options (Guzzle only allow-lists a few).
     *
     * @param  array{host: string, port: int, ip: string}  $target
     * @return array<string, mixed>
     */
    public static function requestOptions(array $target): array
    {
        $ip = str_contains($target['ip'], ':') ? "[{$target['ip']}]" : $target['ip'];

        $tooBig = fn () => throw new UnsafeUrl('That page is too big to check.');

        return [
            // Guzzle allow-lists cURL options; RESOLVE is the one that pins the IP.
            'curl' => [CURLOPT_RESOLVE => ["{$target['host']}:{$target['port']}:{$ip}"]],
            'on_headers' => fn ($response) => (int) $response->getHeaderLine('Content-Length') > self::MAX_BYTES ? $tooBig() : null,
            'progress' => fn ($downloadTotal, $downloaded) => $downloaded > self::MAX_BYTES ? $tooBig() : null,
        ];
    }

    /**
     * GET a user-supplied URL safely, following up to 3 checked redirects.
     * Throws UnsafeUrl when any hop is not allowed; connection errors bubble
     * up as the HTTP client's exceptions. The body is not read.
     */
    public static function fetch(string $url): Response
    {
        for ($hop = 0; $hop <= self::MAX_REDIRECTS; $hop++) {
            $target = self::inspect($url);

            if (! $target['ok']) {
                throw new UnsafeUrl($target['error'] ?? self::PRIVATE_MESSAGE);
            }

            $response = Http::timeout(self::TIMEOUT_SECONDS)
                ->connectTimeout(self::TIMEOUT_SECONDS)
                ->withoutRedirecting()
                ->withUserAgent('VennMonitor/1.0')
                ->withOptions(self::requestOptions($target))
                ->get($url);

            $location = $response->header('Location');

            if (! $response->redirect() || $location === '') {
                return $response;
            }

            $url = self::absolute($location, $url);
        }

        throw new UnsafeUrl('That URL redirects too many times.');
    }

    /** Resolve a Location header against the URL it came from. */
    private static function absolute(string $location, string $base): string
    {
        if (preg_match('#^https?://#i', $location)) {
            return $location;
        }

        $b = parse_url($base);
        $origin = $b['scheme'].'://'.$b['host'].(isset($b['port']) ? ':'.$b['port'] : '');

        if (str_starts_with($location, '//')) {
            return $b['scheme'].':'.$location;
        }

        if (str_starts_with($location, '/')) {
            return $origin.$location;
        }

        $dir = preg_replace('#/[^/]*$#', '/', $b['path'] ?? '/');

        return $origin.$dir.$location;
    }

    private static function inCidr(string $ip, string $cidr): bool
    {
        [$subnet, $bits] = explode('/', $cidr);
        $ipBin = inet_pton($ip);
        $subnetBin = inet_pton($subnet);

        if ($ipBin === false || $subnetBin === false || strlen($ipBin) !== strlen($subnetBin)) {
            return false;
        }

        $bits = (int) $bits;
        $bytes = intdiv($bits, 8);

        if (substr($ipBin, 0, $bytes) !== substr($subnetBin, 0, $bytes)) {
            return false;
        }

        $rest = $bits % 8;

        if ($rest === 0) {
            return true;
        }

        $mask = chr((0xFF << (8 - $rest)) & 0xFF);

        return ($ipBin[$bytes] & $mask) === ($subnetBin[$bytes] & $mask);
    }

    /** @return list<string> */
    private static function resolve(string $host): array
    {
        if (self::$resolver) {
            return array_values((self::$resolver)($host));
        }

        $records = @dns_get_record($host, DNS_A | DNS_AAAA) ?: [];

        return array_values(array_filter(array_map(
            fn (array $r) => $r['ip'] ?? $r['ipv6'] ?? null,
            $records,
        )));
    }
}
