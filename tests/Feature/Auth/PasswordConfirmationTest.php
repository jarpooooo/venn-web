<?php

use App\Models\User;

test('confirm password goes to the Venn account page (no starter page)', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('password.confirm'))
        ->assertRedirect('/settings/account');
});

test('password confirmation requires authentication', function () {
    $response = $this->get(route('password.confirm'));

    $response->assertRedirect(route('login'));
});
