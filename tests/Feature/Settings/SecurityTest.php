<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('old security page goes to the Venn change password page', function () {
    $this->actingAs(User::factory()->create())
        ->get('/settings/security')
        ->assertRedirect('/settings/password');
});

test('password can be updated', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from('/settings/password')
        ->put(route('user-password.update'), [
            'current_password' => 'password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect('/settings/password');

    expect(Hash::check('new-password', $user->refresh()->password))->toBeTrue();
});

test('unverified users cannot change the password', function () {
    $this->actingAs(User::factory()->unverified()->create())
        ->put(route('user-password.update'), [
            'current_password' => 'password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ])
        ->assertRedirect();
});
