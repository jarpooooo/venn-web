<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

function changePassword(User $user, array $data)
{
    return test()->actingAs($user)->from('/settings/password')->put('/settings/password', [
        'current_password' => 'old-password',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
        ...$data,
    ]);
}

it('shows the Venn change password page', function () {
    $this->actingAs(User::factory()->create())->get('/settings/password')
        ->assertOk()->assertInertia(fn ($page) => $page->component('console/settings-password'));
});

it('sends guests to sign in', function () {
    $this->get('/settings/password')->assertRedirect('/login');
});

it('rejects a wrong current password and bad new ones', function (array $data, string $field, string $message) {
    $user = User::factory()->create(['password' => 'old-password']);

    changePassword($user, $data)->assertSessionHasErrors([$field => $message]);

    expect(Hash::check('old-password', $user->fresh()->password))->toBeTrue();
})->with([
    'wrong current' => [['current_password' => 'wrong-one'], 'current_password', 'That password is wrong.'],
    'too short' => [['password' => 'short', 'password_confirmation' => 'short'], 'password', 'Use at least 8 characters.'],
    'no match' => [['password_confirmation' => 'different-1'], 'password', "Passwords don't match."],
]);

it('changes the password and signs out other devices', function () {
    config(['session.driver' => 'database']);
    $user = User::factory()->create(['password' => 'old-password', 'remember_token' => 'old-token']);
    DB::table('sessions')->insert([
        'id' => 'other-device', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time(),
    ]);

    changePassword($user, [])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/settings/password')
        ->assertInertiaFlash('toast.message', 'Password changed.');

    $user->refresh();
    expect(Hash::check('new-password-1', $user->password))->toBeTrue()
        ->and($user->remember_token)->not->toBe('old-token')
        ->and(DB::table('sessions')->where('id', 'other-device')->exists())->toBeFalse();
});

it('sends old starter settings pages to the Venn pages', function (string $from, string $to) {
    $this->actingAs(User::factory()->create())->get($from)->assertRedirect($to);
})->with([
    ['/settings', '/settings/account'],
    ['/settings/profile', '/settings/account'],
    ['/settings/security', '/settings/password'],
    ['/settings/appearance', '/settings/account'],
    ['/user/confirm-password', '/settings/account'],
]);

it('has no two-factor or passkey pages', function () {
    $this->get('/two-factor-challenge')->assertNotFound();
});

it('links the account page to the Venn page', function () {
    expect(file_get_contents(resource_path('js/pages/console/settings-account.tsx')))
        ->toContain('/settings/password')
        ->not->toContain('/settings/security');
});
