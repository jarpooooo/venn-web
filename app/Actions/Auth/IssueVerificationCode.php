<?php

namespace App\Actions\Auth;

use App\Mail\VerificationCodeMail;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

class IssueVerificationCode
{
    public const TTL_MINUTES = 10;

    /** Make a new 6-digit code, store only its hash, and mail it. */
    public function __invoke(User $user): void
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $user->forceFill([
            'verification_code_hash' => Hash::make($code),
            'verification_expires_at' => now()->addMinutes(self::TTL_MINUTES),
        ])->save();

        Mail::to($user)->send(new VerificationCodeMail($code, self::TTL_MINUTES));
    }
}
