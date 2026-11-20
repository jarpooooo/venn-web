<?php

namespace App\Actions\Auth;

use App\Mail\VerificationCodeMail;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class IssueVerificationCode
{
    public const TTL_MINUTES = 10;

    /**
     * Make a new 6-digit code, store only its hash, and mail it.
     * Returns false when the mail could not be sent (account stays saved).
     */
    public function __invoke(User $user): bool
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $user->forceFill([
            'verification_code_hash' => Hash::make($code),
            'verification_expires_at' => now()->addMinutes(self::TTL_MINUTES),
        ])->save();

        try {
            Mail::to($user)->send(new VerificationCodeMail($code, self::TTL_MINUTES));
        } catch (Throwable $e) {
            // Never log the code itself.
            Log::warning('Verification mail failed', ['user' => $user->public_id, 'error' => $e->getMessage()]);

            return false;
        }

        return true;
    }
}
