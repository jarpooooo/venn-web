<?php

namespace App\Rules;

use App\Support\SafeUrl;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Throwable;

/**
 * W11k: one quick request before we start monitoring. Any HTTP answer counts
 * (even 404/500); only "no answer" (DNS, refused, timeout) fails. Goes through
 * SafeUrl, so the request is pinned to a public IP and redirects are ignored.
 */
class RespondingUrl implements ValidationRule
{
    public const MESSAGE = "That URL didn't respond. Check it and try again.";

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        try {
            SafeUrl::get((string) $value, 5);
        } catch (Throwable) {
            $fail(self::MESSAGE);
        }
    }
}
