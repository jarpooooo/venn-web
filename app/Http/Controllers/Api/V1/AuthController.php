<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Auth\IssueVerificationCode;
use App\Http\Requests\Api\V1\VerifyEmailRequest;
use App\Support\Mock;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Register / login live in Fortify (/register, /login). This controller only
 * handles the session logout, the 6-digit email code, and GitHub placeholders.
 */
class AuthController extends ApiController
{
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return $this->noContent();
    }

    public function verifyEmail(VerifyEmailRequest $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->hasVerifiedEmail()) {
            if (! $user->verification_code_hash || ! Hash::check($request->validated('code'), $user->verification_code_hash)) {
                throw ValidationException::withMessages(['code' => 'That code is wrong.']);
            }

            if (! $user->verification_expires_at || $user->verification_expires_at->isPast()) {
                throw ValidationException::withMessages(['code' => 'That code expired. Request a new one.']);
            }

            $user->forceFill([
                'email_verified_at' => now(),
                'verification_code_hash' => null,
                'verification_expires_at' => null,
            ])->save();

            event(new Verified($user));
        }

        return $this->ok(MeController::userPayload($user), ['next' => 'workspace']);
    }

    public function resendCode(Request $request, IssueVerificationCode $issue): JsonResponse
    {
        $user = $request->user();

        if (! $user->hasVerifiedEmail() && ! $issue($user)) {
            return response()->json([
                'message' => "We couldn't send the email. Try again in a moment.",
                'errors' => (object) [],
            ], 503);
        }

        return $this->noContent();
    }

    public function githubRedirect(): JsonResponse
    {
        // TODO(real): Socialite::driver('github')->redirect().
        return $this->ok(['redirect_url' => 'https://github.com/login/oauth/authorize?client_id=mock&scope=read:user,user:email']);
    }

    public function githubCallback(): JsonResponse
    {
        // TODO(real): Socialite user, find or create, log in.
        return $this->ok(Mock::user(), ['next' => 'workspace']);
    }
}
