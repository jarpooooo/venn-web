<?php

use App\Models\User;
use Illuminate\Support\Facades\Mail;

beforeEach(function () {
    Mail::fake();
    $this->user = User::factory()->create(['email' => 'raka@venn.dev', 'password' => 'secret123']);
});

it('needs the current password to change email', function () {
    $this->actingAs($this->user)
        ->patchJson('/api/v1/settings/account', ['name' => 'Raka', 'email' => 'new@venn.dev'])
        ->assertUnprocessable()->assertJsonValidationErrors('current_password');

    $this->actingAs($this->user)
        ->patchJson('/api/v1/settings/account', ['name' => 'Raka', 'email' => 'new@venn.dev', 'current_password' => 'nope'])
        ->assertUnprocessable()->assertJsonPath('errors.current_password.0', 'That password is wrong.');

    expect($this->user->fresh()->email)->toBe('raka@venn.dev');

    $this->actingAs($this->user)
        ->patchJson('/api/v1/settings/account', ['name' => 'Raka', 'email' => 'new@venn.dev', 'current_password' => 'secret123'])
        ->assertOk()->assertJsonPath('data.email_verified', false);
});

it('does not need a password to change only the name', function () {
    $this->actingAs($this->user)
        ->patchJson('/api/v1/settings/account', ['name' => 'Raka P', 'email' => 'raka@venn.dev'])
        ->assertOk()->assertJsonPath('data.name', 'Raka P');
});

it('needs email and password to delete the account', function () {
    $this->actingAs($this->user)
        ->deleteJson('/api/v1/settings/account', ['confirm' => 'raka@venn.dev', 'current_password' => 'wrong'])
        ->assertUnprocessable()->assertJsonPath('errors.current_password.0', 'That password is wrong.');

    expect(User::find($this->user->id))->not->toBeNull();

    $this->actingAs($this->user)
        ->deleteJson('/api/v1/settings/account', ['confirm' => 'raka@venn.dev', 'current_password' => 'secret123'])
        ->assertNoContent();

    expect(User::find($this->user->id))->toBeNull();
});

it('rate limits password checks to 5 per minute', function () {
    foreach (range(1, 5) as $attempt) {
        $this->actingAs($this->user)
            ->deleteJson('/api/v1/settings/account', ['confirm' => 'raka@venn.dev', 'current_password' => 'wrong'])
            ->assertUnprocessable();
    }

    $this->actingAs($this->user)
        ->deleteJson('/api/v1/settings/account', ['confirm' => 'raka@venn.dev', 'current_password' => 'secret123'])
        ->assertTooManyRequests();

    expect(User::find($this->user->id))->not->toBeNull();
});
