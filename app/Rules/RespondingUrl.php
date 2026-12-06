<?php

namespace App\Rules;

use App\Exceptions\UnsafeUrl;
use App\Support\UrlSafetyGuard;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Throwable;

/**
 * W11k: one quick request before we start monitoring. Any HTTP answer counts
 * (even 404/500); only "no answer" (DNS, refused, timeout) fails. Goes through
 * UrlSafetyGuard: pinned IP, max 3 checked redirects, 5 s timeout.
 */
class RespondingUrl implements ValidationRule
{
    public const MESSAGE = "That URL didn't respond. Check it and try again.";

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $url = (string) $value;
        $first = UrlSafetyGuard::inspect($url);

        // A private first hop is PublicUrl's error; don't report it twice.
        if (! $first['ok'] && ($first['error'] ?? null) === UrlSafetyGuard::PRIVATE_MESSAGE) {
            return;
        }

        try {
            UrlSafetyGuard::fetch($url);
        } catch (UnsafeUrl $e) {
            $fail($e->getMessage());
        } catch (Throwable) {
            $fail(self::MESSAGE);
        }
    }
}
