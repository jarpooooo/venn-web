<?php

namespace App\Rules;

use App\Support\SafeUrl;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * W11j: the monitor must not reach private or local networks (SSRF guard).
 * Uses SafeUrl, which also pins the checked IP for the real request.
 */
class PublicUrl implements ValidationRule
{
    public const MESSAGE = SafeUrl::PRIVATE_MESSAGE;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $target = SafeUrl::inspect((string) $value);

        // Unresolvable hosts are RespondingUrl's job ("didn't respond").
        if (! $target['ok'] && ($target['error'] ?? null) === self::MESSAGE) {
            $fail(self::MESSAGE);
        }
    }
}
