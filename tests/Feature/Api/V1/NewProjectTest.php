<?php

use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/** A user who already has a workspace, as every real user does after onboarding. */
function ownerWithWorkspace(bool $verified = true): User
{
    $user = $verified ? User::factory()->create() : User::factory()->unverified()->create();
    Workspace::factory()->for($user, 'owner')->create();

    return $user;
}

function urlProject(array $override = []): array
{
    return [...['source' => 'url', 'name' => 'Kampus website', 'url' => 'https://93.184.216.34', 'interval_minutes' => 5], ...$override];
}

it('starts monitoring a public URL that responds', function () {
    Http::fake(['*' => Http::response('ok', 200)]);

    $this->actingAs(ownerWithWorkspace())->postJson('/api/v1/projects', urlProject())
        ->assertCreated()
        ->assertJsonPath('data.source', 'url')
        ->assertJsonPath('data.monitoring.alert_failed_checks', 3);
});

it('rejects private or local addresses without calling them', function (string $url) {
    Http::fake();

    $this->actingAs(User::factory()->create())->postJson('/api/v1/projects', urlProject(['url' => $url]))
        ->assertUnprocessable()
        ->assertJsonPath('errors.url.0', "Private or local addresses can't be monitored.");

    Http::assertNothingSent();
})->with([
    'http://192.168.1.20:3000',
    'http://localhost:8000',
    'http://127.0.0.1',
    'http://10.0.0.5',
    'http://[::1]/',
    'http://printer.local',
]);

it('rejects a URL that does not respond', function () {
    Http::fake(fn () => throw new ConnectionException('timeout'));

    $this->actingAs(User::factory()->create())->postJson('/api/v1/projects', urlProject())
        ->assertUnprocessable()
        ->assertJsonPath('errors.url.0', "That URL didn't respond. Check it and try again.");
});

it('blocks GitHub import until the email is verified', function () {
    $this->actingAs(User::factory()->unverified()->create())->postJson('/api/v1/projects', [
        'source' => 'github', 'name' => 'portfolio-2026', 'repo' => 'fajar-dev/portfolio-2026', 'branch' => 'main',
    ])->assertForbidden()->assertJsonPath('message', 'Verify your email to deploy.');
});

it('lets unverified users monitor a URL', function () {
    Http::fake();

    $this->actingAs(ownerWithWorkspace(verified: false))->postJson('/api/v1/projects', urlProject())
        ->assertCreated();
});

it('renders the phase 2 pages', function (string $url, string $component) {
    $this->actingAs(User::factory()->create())->get($url)
        ->assertOk()->assertInertia(fn ($page) => $page->component($component));
})->with([
    ['/projects/new', 'console/new-project'],
    ['/projects/new?source=github', 'console/new-project'],
    ['/deployments', 'console/deployments'],
    ['/monitoring', 'console/monitoring'],
    ['/runtimes', 'console/runtimes'],
]);

it('blocks deploys until the email is verified', function () {
    $user = ownerWithWorkspace(verified: false);
    $project = Project::factory()->github()->for($user->currentWorkspace())->create(['public_id' => 'prj_a1b2c3']);

    $this->actingAs($user)
        ->postJson("/api/v1/projects/{$project->public_id}/deployments", ['environment' => 'production'])
        ->assertForbidden()->assertJsonPath('message', 'Verify your email to deploy.');
});

it('renders the phase 3 pages', function (string $url, string $component) {
    $user = User::factory()->create();
    Project::factory()
        ->for(Workspace::factory()->for($user, 'owner'))
        ->create(['public_id' => 'prj_phase3']);

    $this->actingAs($user)->get($url)
        ->assertOk()->assertInertia(fn ($page) => $page->component($component));
})->with([
    ['/projects/prj_phase3/metrics', 'console/project-metrics'],
    ['/projects/prj_phase3/runtimes', 'console/project-runtimes'],
    ['/projects/prj_phase3/settings', 'console/project-settings'],
    ['/projects/prj_phase3', 'console/project-overview'],
]);
