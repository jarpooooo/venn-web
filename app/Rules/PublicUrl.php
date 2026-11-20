<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * W11j: the monitor must not reach private or local networks (SSRF guard).
 * Resolves the host and rejects loopback, private, link-local and reserved IPs.
 */
class PublicUrl implements ValidationRule
{
    public const MESSAGE = "Private or local addresses can't be monitored.";

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $host = parse_url((string) $value, PHP_URL_HOST);

        if (! is_string($host) || $host === '') {
            return; // the `url` rule reports malformed input
        }

        $host = trim(strtolower($host), '[]');

        if ($host === 'localhost' || str_ends_with($host, '.localhost') || str_ends_with($host, '.local') || str_ends_with($host, '.internal')) {
            $fail(self::MESSAGE);

            return;
        }

        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : $this->resolve($host);

        foreach ($ips as $ip) {
            if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                $fail(self::MESSAGE);

                return;
            }
        }
    }

    /** @return list<string> */
    private function resolve(string $host): array
    {
        $records = @dns_get_record($host, DNS_A | DNS_AAAA) ?: [];

        return array_values(array_filter(array_map(
            fn (array $r) => $r['ip'] ?? $r['ipv6'] ?? null,
            $records,
        )));
    }
}
