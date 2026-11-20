<?php

use App\Mail\VerificationCodeMail;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

function userWithCode(string $code = '482913', int $expiresInMinutes = 10): User
{
    return User::factory()->unverified()->create([
        'verification_code_hash' => Hash::make($code),
        'verification_expires_at' => now()->addMinutes($expiresInMinutes),
    ]);
}

it('creates user, personal workspace, settings and mails a code on register', function () {
    Mail::fake();

    $this->post(route('register.store'), [
        'name' => 'Raka Pratama',
        'email' => 'raka@venn.dev',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertSessionHasNoErrors();

    $user = User::where('email', 'raka@venn.dev')->firstOrFail();

    expect($user->public_id)->toStartWith('usr_')
        ->and($user->email_verified_at)->toBeNull()
        ->and($user->verification_code_hash)->not->toBeNull()
        ->and($user->verification_expires_at->isFuture())->toBeTrue();

    $workspace = $user->workspaces()->sole();
    expect($workspace->type)->toBe('personal')
        ->and($workspace->name)->toBe('Raka Pratama')
        ->and($workspace->slug)->toBe('raka-pratama');

    expect($user->notificationSetting)->in_app->toBeTrue()->email->toBeTrue();

    Mail::assertSent(VerificationCodeMail::class, function ($mail) use ($user) {
        return $mail->hasTo($user->email)
            && preg_match('/^\d{6}$/', $mail->code)
            && Hash::check($mail->code, $user->verification_code_hash);
    });
});

it('verifies with the right code and never returns it', function () {
    $user = userWithCode('482913');

    $response = $this->actingAs($user)->postJson('/api/v1/auth/verify-email', ['code' => '482913'])
        ->assertOk()
        ->assertJsonPath('data.id', $user->public_id)
        ->assertJsonPath('data.email_verified', true);

    expect($response->getContent())->not->toContain('482913')
        ->and($user->fresh()->email_verified_at)->not->toBeNull()
        ->and($user->fresh()->verification_code_hash)->toBeNull();
});

it('rejects a wrong code', function () {
    $user = userWithCode('482913');

    $this->actingAs($user)->postJson('/api/v1/auth/verify-email', ['code' => '000000'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.code.0', 'That code is wrong.');

    expect($user->fresh()->email_verified_at)->toBeNull();
});

it('rejects an expired code', function () {
    $user = userWithCode('482913', expiresInMinutes: -1);

    $this->actingAs($user)->postJson('/api/v1/auth/verify-email', ['code' => '482913'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.code.0', 'That code expired. Request a new one.');
});

it('validates code format', function () {
    $this->actingAs(userWithCode())->postJson('/api/v1/auth/verify-email', ['code' => '12'])
        ->assertUnprocessable()->assertJsonValidationErrors('code');
});

it('resends a new code and throttles to 1 per minute', function () {
    Mail::fake();
    $user = userWithCode('482913');

    $this->actingAs($user)->postJson('/api/v1/auth/resend-code')->assertNoContent();
    $this->actingAs($user)->postJson('/api/v1/auth/resend-code')->assertTooManyRequests();

    Mail::assertSentCount(1);
    expect(Hash::check('482913', $user->fresh()->verification_code_hash))->toBeFalse();
});

it('returns the logged in user on /me', function () {
    $user = User::factory()->create(['name' => 'Raka']);
    $workspace = $user->workspaces()->create(['type' => 'personal', 'name' => 'Raka', 'slug' => 'raka']);

    $this->actingAs($user)->getJson('/api/v1/me')
        ->assertOk()
        ->assertJsonPath('data.user.id', $user->public_id)
        ->assertJsonPath('data.user.email', $user->email)
        ->assertJsonPath('data.user.email_verified', true)
        ->assertJsonPath('data.current_workspace.id', $workspace->public_id)
        ->assertJsonMissingPath('data.user.verification_code_hash');
});

it('returns 401 on /me without login', function () {
    $this->getJson('/api/v1/me')->assertUnauthorized();
});

it('logs out the session', function () {
    $this->actingAs(User::factory()->create())->postJson('/api/v1/auth/logout')->assertNoContent();
    $this->assertGuest('web');
});

it('keeps the account and flags the verify page when the code mail fails', function () {
    Mail::shouldReceive('to')->andThrow(new RuntimeException('SMTP down'));

    $this->post(route('register.store'), [
        'name' => 'Raka', 'email' => 'raka@venn.dev',
        'password' => 'password', 'password_confirmation' => 'password',
    ])->assertSessionHasNoErrors();

    expect(User::where('email', 'raka@venn.dev')->exists())->toBeTrue();

    $this->get(route('verification.notice'))
        ->assertInertia(fn ($page) => $page->component('account/verify')->where('mailFailed', true));
});

it('returns 503 when resending fails', function () {
    Mail::shouldReceive('to')->andThrow(new RuntimeException('SMTP down'));

    $this->actingAs(userWithCode())->postJson('/api/v1/auth/resend-code')
        ->assertStatus(503)->assertJsonStructure(['message', 'errors']);
});

it('renders the Venn auth pages', function (string $route, string $component) {
    $this->get(route($route))->assertInertia(fn ($page) => $page->component($component));
})->with([
    ['login', 'account/signin'],
    ['register', 'account/signup'],
    ['password.request', 'account/forgot-password'],
]);
