<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\LoginRequest;
use App\Http\Requests\Api\V1\RegisterRequest;
use App\Http\Requests\Api\V1\VerifyEmailRequest;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class AuthController extends ApiController
{
    public function register(RegisterRequest $request): JsonResponse
    {
        // TODO(real): create user, start session, send verify code mail.
        $user = Mock::user([
            'name' => $request->validated('name'),
            'email' => $request->validated('email'),
            'verified' => false,
            'email_verified_at' => null,
        ]);

        return $this->ok($user, ['next' => 'verify_email'], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        // TODO(real): Auth::attempt() + session regenerate. Mock accepts password "password".
        if ($request->validated('password') !== Mock::LOGIN_PASSWORD) {
            throw ValidationException::withMessages(['email' => 'Email or password is wrong.']);
        }

        return $this->ok(Mock::user(['email' => $request->validated('email')]));
    }

    public function logout(): JsonResponse
    {
        // TODO(real): Auth::guard('web')->logout(), invalidate session.
        return $this->noContent();
    }

    public function verifyEmail(VerifyEmailRequest $request): JsonResponse
    {
        // TODO(real): compare with stored hashed code + expiry. Mock code is 123456.
        if ($request->validated('code') !== Mock::VERIFY_CODE) {
            throw ValidationException::withMessages(['code' => 'That code is wrong.']);
        }

        return $this->ok(Mock::user(), ['next' => 'workspace']);
    }

    public function resendCode(): JsonResponse
    {
        // TODO(real): throttle + send new code mail.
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
