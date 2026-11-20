<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * W11k: one quick request before we start monitoring. Any HTTP answer counts
 * (even 404/500); only "no answer" (DNS, refused, timeout) fails.
 * Redirects are not followed, so a public URL can't bounce us to a private one.
 */
class RespondingUrl implements ValidationRule
{
    public const MESSAGE = "That URL didn't respond. Check it and try again.";

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        try {
            Http::timeout(5)
                ->connectTimeout(5)
                ->withoutRedirecting()
                ->withUserAgent('VennMonitor/1.0')
                ->get((string) $value);
        } catch (Throwable) {
            $fail(self::MESSAGE);
        }
    }
}
