<?php

use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    config([
        'services.github.client_id' => 'cid',
        'services.github.client_secret' => 'secret',
        'services.github.redirect' => 'http://localhost/auth/github/callback',
    ]);
});

function fakeGithubLogin(array $profile = [], ?array $emails = null): void
{
    Http::fake([
        'github.com/login/oauth/access_token' => Http::response(['access_token' => 'tok', 'token_type' => 'bearer']),
        'api.github.com/user/emails' => Http::response($emails ?? [
            ['email' => 'Dev@Example.com', 'primary' => true, 'verified' => true],
        ]),
        'api.github.com/user' => Http::response([...['id' => 4242, 'login' => 'devcat', 'name' => 'Dev Cat'], ...$profile]),
    ]);
}

/** Runs the redirect first so the callback has a valid state. */
function githubCallback($test, string $code = 'abc')
{
    $location = $test->get('/auth/github/redirect')->headers->get('Location');
    parse_str(parse_url($location, PHP_URL_QUERY), $q);

    return $test->get('/auth/github/callback?code='.$code.'&state='.$q['state']);
}

it('sends the user to GitHub with a state', function () {
    $response = $this->get('/auth/github/redirect');

    $response->assertRedirectContains('https://github.com/login/oauth/authorize?');
    parse_str(parse_url($response->headers->get('Location'), PHP_URL_QUERY), $q);
    expect($q['client_id'])->toBe('cid')
        ->and($q['scope'])->toBe('read:user user:email')
        ->and($q['state'])->toHaveLength(40)
        ->and($q['redirect_uri'])->toBe('http://localhost/auth/github/callback');
});

it('says so when GitHub is not configured', function () {
    config(['services.github.client_id' => null]);

    $this->get('/auth/github/redirect')->assertRedirect('/login?github=unavailable');
});

it('rejects a callback with the wrong state', function () {
    fakeGithubLogin();

    $this->get('/auth/github/callback?code=abc&state=nope')->assertRedirect('/login?github=failed');

    $this->assertGuest();
    expect(User::count())->toBe(0);
    Http::assertNothingSent();
});

it('creates a verified account and signs in a new GitHub user', function () {
    fakeGithubLogin();

    githubCallback($this)->assertRedirect('/workspace');

    $user = User::sole();
    expect($user->github_id)->toBe('4242')
        ->and($user->github_username)->toBe('devcat')
        ->and($user->email)->toBe('dev@example.com')
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->password)->toBeNull();
    $this->assertAuthenticatedAs($user);
});

it('signs in the same user the next time', function () {
    fakeGithubLogin();
    $user = User::factory()->create(['github_id' => '4242', 'github_username' => 'old-name', 'email' => 'other@example.com']);

    githubCallback($this)->assertRedirect('/workspace');

    expect(User::count())->toBe(1)->and($user->fresh()->github_username)->toBe('devcat');
    $this->assertAuthenticatedAs($user);
});

it('links GitHub to an existing account with the same verified email', function () {
    fakeGithubLogin();
    $user = User::factory()->create(['email' => 'dev@example.com']);

    githubCallback($this);

    expect(User::count())->toBe(1)->and($user->fresh()->github_id)->toBe('4242');
});

it('never links by an unverified GitHub email', function () {
    fakeGithubLogin(emails: [['email' => 'dev@example.com', 'primary' => true, 'verified' => false]]);
    User::factory()->create(['email' => 'dev@example.com']);

    githubCallback($this)->assertRedirect('/login?github=failed');

    $this->assertGuest();
});

it('connects GitHub to the signed-in user', function () {
    fakeGithubLogin(emails: []);
    $user = User::factory()->create();

    $this->actingAs($user);
    githubCallback($this)->assertRedirect('/settings/account');

    expect($user->fresh()->github_username)->toBe('devcat');
});

it('refuses to connect a GitHub account that belongs to someone else', function () {
    fakeGithubLogin();
    User::factory()->create(['github_id' => '4242']);
    $me = User::factory()->create();

    $this->actingAs($me);
    githubCallback($this)->assertRedirect('/settings/account?github=taken');

    expect($me->fresh()->github_id)->toBeNull();
});

it('lists the public repos of the connected user, marking imported and supported ones', function () {
    $user = User::factory()->create(['github_id' => '1', 'github_username' => 'devcat']);
    $workspace = Workspace::factory()->for($user, 'owner')->create();
    Project::factory()->github()->for($workspace)->create(['repo_full_name' => 'devcat/site']);
    Http::fake(['api.github.com/users/devcat/repos*' => Http::response([
        ['name' => 'site', 'full_name' => 'devcat/site', 'owner' => ['login' => 'devcat'], 'language' => 'JavaScript', 'default_branch' => 'main', 'pushed_at' => '2026-12-01T10:00:00Z', 'private' => false],
        ['name' => 'api', 'full_name' => 'devcat/api', 'owner' => ['login' => 'devcat'], 'language' => 'Python', 'default_branch' => 'master', 'pushed_at' => '2026-11-01T10:00:00Z', 'private' => false],
        ['name' => 'secret', 'full_name' => 'devcat/secret', 'owner' => ['login' => 'devcat'], 'language' => 'TypeScript', 'default_branch' => 'main', 'pushed_at' => '2026-11-01T10:00:00Z', 'private' => true],
    ])]);

    $this->actingAs($user)->getJson('/api/v1/github/repos')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.full_name', 'devcat/site')
        ->assertJsonPath('data.0.imported', true)
        ->assertJsonPath('data.0.supported', true)
        ->assertJsonPath('data.1.supported', false)
        ->assertJsonPath('data.1.default_branch', 'master');
});

it('filters repos by search and returns nothing when GitHub is not connected', function () {
    $user = User::factory()->create(['github_id' => '1', 'github_username' => 'devcat']);
    Http::fake(['api.github.com/users/devcat/repos*' => Http::response([
        ['name' => 'site', 'full_name' => 'devcat/site', 'owner' => ['login' => 'devcat'], 'language' => 'HTML', 'default_branch' => 'main', 'pushed_at' => '2026-12-01T10:00:00Z', 'private' => false],
        ['name' => 'blog', 'full_name' => 'devcat/blog', 'owner' => ['login' => 'devcat'], 'language' => 'HTML', 'default_branch' => 'main', 'pushed_at' => '2026-12-01T10:00:00Z', 'private' => false],
    ])]);

    $this->actingAs($user)->getJson('/api/v1/github/repos?search=blo')->assertJsonCount(1, 'data');

    $this->actingAs(User::factory()->create())->getJson('/api/v1/github/repos')
        ->assertOk()->assertJsonPath('data', [])->assertJsonPath('meta.connected', false);
});

it('lists branches of a public repo and handles GitHub errors', function () {
    Http::fake([
        'api.github.com/repos/devcat/site/branches*' => Http::response([['name' => 'main'], ['name' => 'dev']]),
        'api.github.com/repos/devcat/site' => Http::response(['default_branch' => 'main', 'private' => false]),
        'api.github.com/repos/devcat/gone*' => Http::response([], 404),
    ]);
    $user = User::factory()->create();

    $this->actingAs($user)->getJson('/api/v1/github/repos/devcat/site/branches')
        ->assertOk()
        ->assertJsonPath('data.0', ['name' => 'main', 'default' => true])
        ->assertJsonPath('data.1', ['name' => 'dev', 'default' => false]);

    $this->actingAs($user)->getJson('/api/v1/github/repos/devcat/gone/branches')->assertNotFound();
});

it('needs a signed-in user for the repo endpoints', function () {
    $this->getJson('/api/v1/github/repos')->assertUnauthorized();
    $this->getJson('/api/v1/github/repos/a/b/branches')->assertUnauthorized();
});
