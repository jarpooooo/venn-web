<?php

use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

function urlProject(array $override = []): array
{
    return [...['source' => 'url', 'name' => 'Kampus website', 'url' => 'https://93.184.216.34', 'interval_minutes' => 5], ...$override];
}

it('starts monitoring a public URL that responds', function () {
    Http::fake(['*' => Http::response('ok', 200)]);

    $this->actingAs(User::factory()->create())->postJson('/api/v1/projects', urlProject())
        ->assertCreated()
        ->assertJsonPath('data.source', 'url')
        ->assertJsonPath('data.alert_rule.failed_checks_threshold', 3);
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

    $this->actingAs(User::factory()->unverified()->create())->postJson('/api/v1/projects', urlProject())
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
    $this->actingAs(User::factory()->unverified()->create())
        ->postJson('/api/v1/projects/prj_a1b2c3/deployments', ['environment' => 'production'])
        ->assertForbidden()->assertJsonPath('message', 'Verify your email to deploy.');
});

it('renders the phase 3 pages', function (string $url, string $component) {
    $this->actingAs(User::factory()->create())->get($url)
        ->assertOk()->assertInertia(fn ($page) => $page->component($component));
})->with([
    ['/projects/invoice-desk/metrics', 'console/project-metrics'],
    ['/projects/invoice-desk/runtimes', 'console/project-runtimes'],
    ['/projects/invoice-desk/settings', 'console/project-settings'],
    ['/projects/invoice-desk?state=pending', 'console/project-overview'],
    ['/projects/invoice-desk?state=suspended', 'console/project-overview'],
]);
