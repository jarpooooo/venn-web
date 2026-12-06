<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('shows the Venn change password page', function () {
    $this->actingAs(User::factory()->create())->get('/settings/password')
        ->assertOk()->assertInertia(fn ($page) => $page->component('console/settings-password'));
});

it('sends guests to sign in', function () {
    $this->get('/settings/password')->assertRedirect('/login');
});

it('changes the password with the current one', function () {
    $user = User::factory()->create(['password' => 'old-password']);

    $this->actingAs($user)->from('/settings/password')->put('/settings/password', [
        'current_password' => 'wrong-one',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertSessionHasErrors('current_password');

    $this->actingAs($user)->from('/settings/password')->put('/settings/password', [
        'current_password' => 'old-password',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertSessionHasNoErrors()->assertRedirect('/settings/password');

    expect(Hash::check('new-password-1', $user->fresh()->password))->toBeTrue();
});

it('links the account page to the Venn page, not the starter one', function () {
    expect(file_get_contents(resource_path('js/pages/console/settings-account.tsx')))
        ->toContain('/settings/password')
        ->not->toContain('/settings/security');
});
