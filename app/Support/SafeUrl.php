<?php

namespace App\Support;

use App\Exceptions\UnsafeUrl;
use Closure;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/**
 * Outbound requests to user-supplied URLs (URL monitor, checks) without SSRF.
 *
 * The host is resolved once, every address must be public, and the request is
 * pinned to that address with CURLOPT_RESOLVE. curl then never looks the host
 * up again, so a DNS answer that changes between our check and the request
 * (DNS rebinding) cannot point it at 127.0.0.1 or the cloud metadata service.
 * Redirects are not followed for the same reason.
 */
class SafeUrl
{
    public const PRIVATE_MESSAGE = "Private or local addresses can't be monitored.";

    private static ?Closure $resolver = null;

    /** Tests swap DNS for a fake. Null restores the real resolver. */
    public static function resolveUsing(?Closure $resolver): void
    {
        self::$resolver = $resolver;
    }

    /**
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

        if ($host === 'localhost' || preg_match('/\.(localhost|local|internal)$/', $host)) {
            return ['ok' => false, 'error' => self::PRIVATE_MESSAGE];
        }

        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : self::resolve($host);

        if ($ips === []) {
            return ['ok' => false, 'error' => "That URL didn't respond. Check it and try again."];
        }

        foreach ($ips as $ip) {
            if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                return ['ok' => false, 'error' => self::PRIVATE_MESSAGE];
            }
        }

        return [
            'ok' => true,
            'host' => $host,
            'port' => (int) ($parts['port'] ?? ($scheme === 'https' ? 443 : 80)),
            'ip' => $ips[0],
        ];
    }

    /**
     * Guzzle options that make curl use the checked address.
     *
     * @param  array{host: string, port: int, ip: string}  $target
     * @return array{curl: array<int, list<string>>}
     */
    public static function pinnedOptions(array $target): array
    {
        $ip = str_contains($target['ip'], ':') ? "[{$target['ip']}]" : $target['ip'];

        return ['curl' => [CURLOPT_RESOLVE => ["{$target['host']}:{$target['port']}:{$ip}"]]];
    }

    /**
     * GET a user-supplied URL safely. Throws when the address is not public;
     * connection errors bubble up as the HTTP client's exceptions.
     */
    public static function get(string $url, int $timeoutSeconds): Response
    {
        $target = self::inspect($url);

        if (! $target['ok']) {
            throw new UnsafeUrl($target['error'] ?? self::PRIVATE_MESSAGE);
        }

        return Http::timeout($timeoutSeconds)
            ->connectTimeout(min(5, $timeoutSeconds))
            ->withoutRedirecting()
            ->withUserAgent('VennMonitor/1.0')
            ->withOptions(self::pinnedOptions($target))
            ->get($url);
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
