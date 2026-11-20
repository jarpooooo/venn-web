<?php

use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;

dataset('dashboard pages', [
    '/projects', '/projects/new', '/deployments', '/monitoring', '/runtimes', '/alerts',
    '/alerts/alert_1', '/projects/invoice-desk', '/projects/invoice-desk/deployments',
    '/projects/invoice-desk/logs', '/projects/invoice-desk/metrics', '/projects/invoice-desk/runtimes',
    '/projects/invoice-desk/settings', '/projects/invoice-desk/alerts',
    '/settings/workspace', '/settings/account', '/workspace', '/start',
]);

it('sends guests to sign in', function (string $url) {
    $this->get($url)->assertRedirect('/login');
})->with('dashboard pages');

it('lets signed-in users open the dashboard', function (string $url) {
    $user = User::factory()->create();
    $user->workspaces()->create(['type' => 'personal', 'name' => 'Me', 'slug' => 'me']);

    $this->actingAs($user)->get($url)->assertOk();
})->with('dashboard pages');

it('returns guests to the page they wanted after signing in', function () {
    $user = User::factory()->create(['password' => 'password']);

    $this->get('/monitoring')->assertRedirect('/login');
    $this->post('/login', ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect('/monitoring');
});

it('hides other users workspaces with 404, not 403', function (string $method) {
    $owner = User::factory()->create();
    $other = Workspace::forceCreate([
        'public_id' => 'wsp_theirs',
        'owner_id' => User::factory()->create()->id,
        'type' => 'team',
        'name' => 'Theirs',
        'slug' => 'theirs',
    ]);

    $this->actingAs($owner)->json($method, '/api/v1/workspaces/wsp_theirs', ['name' => 'Mine now'])
        ->assertNotFound();

    expect($other->fresh()->name)->toBe('Theirs');
})->with(['GET', 'PATCH']);

it('only lists your own workspaces', function () {
    $me = User::factory()->create();
    $me->workspaces()->create(['type' => 'personal', 'name' => 'Mine', 'slug' => 'mine']);
    User::factory()->create()->workspaces()->create(['type' => 'personal', 'name' => 'Theirs', 'slug' => 'theirs']);

    $this->actingAs($me)->getJson('/api/v1/workspaces')
        ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Mine');
});

it('scopes projects to the owner workspaces', function () {
    $me = User::factory()->create();
    $mine = $me->workspaces()->create(['type' => 'personal', 'name' => 'Mine', 'slug' => 'mine']);
    $theirs = User::factory()->create()->workspaces()->create(['type' => 'personal', 'name' => 'Theirs', 'slug' => 'theirs']);
    $mine->projects()->create(['source' => 'url', 'name' => 'mine', 'url' => 'https://a.dev']);
    $theirs->projects()->create(['source' => 'url', 'name' => 'theirs', 'url' => 'https://b.dev']);

    expect(Project::ownedBy($me)->pluck('name')->all())->toBe(['mine']);
});
