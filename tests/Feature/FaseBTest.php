<?php

use App\Mail\VerificationCodeMail;
use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;

beforeEach(function () {
    Http::fake();
    $this->user = User::factory()->create();
    $this->workspace = Workspace::factory()->for($this->user, 'owner')->create();
});

function urlMonitor(array $override = []): array
{
    return [...['source' => 'url', 'name' => 'kampus', 'url' => 'https://93.184.216.34', 'interval_minutes' => 5], ...$override];
}

// ---- B1: real data, no mock ----

it('shows the empty state to a new user, not sample projects', function () {
    $this->actingAs($this->user)->get('/projects')
        ->assertInertia(fn ($page) => $page->component('console/projects')->where('projects', [])->where('recentDeployments', []));
});

it('lists a new URL monitor as first check pending', function () {
    $id = $this->actingAs($this->user)->postJson('/api/v1/projects', urlMonitor())->assertCreated()->json('data.id');

    $this->actingAs($this->user)->get('/projects')->assertInertia(fn ($page) => $page
        ->has('projects', 1)
        ->where('projects.0.id', $id)
        ->where('projects.0.state', 'pending'));
});

it('lists a GitHub import as not deployed yet', function () {
    $this->actingAs($this->user)->postJson('/api/v1/projects', [
        'source' => 'github', 'name' => 'portfolio', 'repo' => 'venn-demo/portfolio-2026', 'branch' => 'main',
    ])->assertCreated()->assertJsonPath('data.state', 'never_deployed');

    expect(Deployment::count())->toBe(0);
});

it('hides other users projects on every project page', function (string $page) {
    $theirs = Project::factory()->create();

    $this->actingAs($this->user)->get("/projects/{$theirs->public_id}{$page}")->assertNotFound();
})->with(['', '/deployments', '/logs', '/metrics', '/runtimes', '/settings', '/alerts']);

it('opens every page of an owned project', function (string $page) {
    $mine = Project::factory()->for($this->workspace)->create();

    $this->actingAs($this->user)->get("/projects/{$mine->public_id}{$page}")->assertOk()
        ->assertInertia(fn ($p) => $p->where('project.id', $mine->public_id));
})->with(['', '/deployments', '/logs', '/metrics', '/runtimes', '/settings', '/alerts']);

// ---- B2: limits on the server ----

it('rejects the 6th project even when the UI is bypassed', function () {
    Project::factory()->count(5)->for($this->workspace)->create();

    $this->actingAs($this->user)->postJson('/api/v1/projects', urlMonitor())
        ->assertUnprocessable()->assertJsonPath('code', 'project_limit');

    expect($this->workspace->projects()->count())->toBe(5);
});

it('rejects a second 1-minute project, on create and on update', function () {
    Project::factory()->for($this->workspace)->create(['interval_minutes' => 1]);
    $other = Project::factory()->for($this->workspace)->create(['interval_minutes' => 5]);

    $this->actingAs($this->user)->postJson('/api/v1/projects', urlMonitor(['interval_minutes' => 1]))
        ->assertUnprocessable()->assertJsonPath('code', 'fast_check_limit');
    $this->actingAs($this->user)->patchJson("/api/v1/projects/{$other->public_id}", ['interval_minutes' => 1])
        ->assertUnprocessable()->assertJsonPath('code', 'fast_check_limit');

    expect($other->fresh()->interval_minutes)->toBe(5);
});

it('allows 10 deploys a day, rejects the 11th, and resets at 00:00 UTC', function () {
    $this->travelTo(now('UTC')->setTime(10, 0));
    $app = Project::factory()->github()->for($this->workspace)->create();
    Deployment::factory()->count(10)->for($app)->create();

    $this->actingAs($this->user)->postJson("/api/v1/projects/{$app->public_id}/deployments", ['environment' => 'production'])
        ->assertUnprocessable()->assertJsonPath('code', 'deploy_limit');

    $this->travelTo(now('UTC')->addDay()->startOfDay()->addMinute());

    $this->actingAs($this->user)->postJson("/api/v1/projects/{$app->public_id}/deployments", ['environment' => 'production'])
        ->assertStatus(202)->assertJsonPath('data.status', 'queued');
});

it('reports real usage in the API and in the sidebar props', function () {
    $app = Project::factory()->github()->for($this->workspace)->create(['interval_minutes' => 1]);
    Deployment::factory()->count(2)->for($app)->create();

    $this->actingAs($this->user)->getJson('/api/v1/usage')
        ->assertJsonPath('data.projects.used', 1)
        ->assertJsonPath('data.deploys.used', 2)
        ->assertJsonPath('data.fast_checks.used', 1);

    $this->actingAs($this->user)->get('/projects')->assertInertia(fn ($page) => $page
        ->where('console.usage.projects.used', 1)
        ->where('console.usage.deploys.used', 2)
        ->has('console.projects', 1));
});

// ---- B3: real actions ----

it('saves project settings to the database', function () {
    $p = Project::factory()->for($this->workspace)->create(['name' => 'old']);

    $this->actingAs($this->user)->patchJson("/api/v1/projects/{$p->public_id}", [
        'name' => 'new name', 'interval_minutes' => 10, 'alert_failed_checks' => 5, 'paused' => true,
    ])->assertOk()->assertJsonPath('data.state', 'paused');

    $p->refresh();
    expect($p->name)->toBe('new name')
        ->and($p->interval_minutes)->toBe(10)
        ->and($p->alert_failed_checks)->toBe(5)
        ->and($p->monitoring_paused_at)->not->toBeNull();
});

it('stops checks while monitoring is paused', function () {
    $p = Project::factory()->for($this->workspace)->create(['monitoring_paused_at' => now()]);

    $this->actingAs($this->user)->postJson("/api/v1/projects/{$p->public_id}/checks/run")
        ->assertStatus(409)->assertJsonPath('code', 'paused');

    expect($p->checks()->count())->toBe(0);
});

it('deletes a project only with its exact name', function () {
    $p = Project::factory()->for($this->workspace)->create(['name' => 'kampus']);

    $this->actingAs($this->user)->deleteJson("/api/v1/projects/{$p->public_id}", ['confirm' => 'Kampus'])
        ->assertUnprocessable();
    $this->actingAs($this->user)->deleteJson("/api/v1/projects/{$p->public_id}", ['confirm' => 'kampus'])
        ->assertNoContent();

    expect(Project::find($p->id))->toBeNull()
        ->and(Project::withTrashed()->find($p->id))->not->toBeNull();
    $this->actingAs($this->user)->get('/projects')->assertInertia(fn ($page) => $page->where('projects', []));
});

it('queues a real deploy, and refuses it without a verified email', function () {
    $app = Project::factory()->github()->for($this->workspace)->create();

    $this->actingAs($this->user)->postJson("/api/v1/projects/{$app->public_id}/deployments", ['environment' => 'production'])
        ->assertStatus(202)->assertJsonPath('data.status', 'queued');
    expect($app->deployments()->where('status', 'queued')->count())->toBe(1);

    $unverified = User::factory()->unverified()->create();
    $theirs = Project::factory()->github()->for(Workspace::factory()->for($unverified, 'owner'))->create();

    $this->actingAs($unverified)->postJson("/api/v1/projects/{$theirs->public_id}/deployments", ['environment' => 'production'])
        ->assertForbidden();
    expect($theirs->deployments()->count())->toBe(0);
});

it('cancels a queued deploy but not a finished one', function () {
    $app = Project::factory()->github()->for($this->workspace)->create();
    $queued = Deployment::factory()->queued()->for($app)->create();
    $done = Deployment::factory()->for($app)->create();

    $this->actingAs($this->user)->postJson("/api/v1/deployments/{$queued->public_id}/cancel")->assertNoContent();
    $this->actingAs($this->user)->postJson("/api/v1/deployments/{$done->public_id}/cancel")->assertStatus(409);

    expect(Deployment::find($queued->id))->toBeNull()->and(Deployment::find($done->id))->not->toBeNull();
});

it('refuses to deploy a URL monitor', function () {
    $site = Project::factory()->for($this->workspace)->create();

    $this->actingAs($this->user)->postJson("/api/v1/projects/{$site->public_id}/deployments", ['environment' => 'production'])
        ->assertUnprocessable()->assertJsonPath('code', 'not_deployable');
});

// ---- B4: onboarding ----

it('skips onboarding for users who already have a project', function (string $url) {
    Project::factory()->for($this->workspace)->create();

    $this->actingAs($this->user)->get($url)->assertRedirect('/projects');
})->with(['/workspace', '/start']);

it('goes register, verify, workspace, monitor a URL, then shows it in projects', function () {
    Mail::fake();
    $code = null;

    $this->post(route('register.store'), [
        'name' => 'Sari', 'email' => 'sari@venn.dev', 'password' => 'password', 'password_confirmation' => 'password',
    ])->assertSessionHasNoErrors();

    Mail::assertSent(VerificationCodeMail::class, function ($mail) use (&$code) {
        $code = $mail->code;

        return true;
    });

    $this->postJson('/api/v1/auth/verify-email', ['code' => $code])->assertOk();
    $this->get('/workspace')->assertOk()->assertInertia(fn ($page) => $page->component('account/workspace'));
    $this->get('/start')->assertOk();

    $id = $this->postJson('/api/v1/projects', urlMonitor(['name' => 'Kampus website']))->assertCreated()->json('data.id');

    $this->get('/projects')->assertInertia(fn ($page) => $page
        ->where('projects.0.id', $id)
        ->where('projects.0.name', 'Kampus website')
        ->where('auth.workspace.slug', 'sari'));
    $this->get('/start')->assertRedirect('/projects');
});

it('builds the monitoring bars from real checks', function () {
    $this->travelTo(now('UTC')->setTime(12, 0));
    $p = Project::factory()->for($this->workspace)->create();
    $p->checks()->create(['ok' => false, 'status_code' => 502, 'checked_at' => now()->subDay()]);
    $p->checks()->create(['ok' => true, 'status_code' => 200, 'response_ms' => 200, 'checked_at' => now()]);

    $this->actingAs($this->user)->get('/monitoring')->assertInertia(fn ($page) => $page
        ->where('rows.0.days.29', 'up')
        ->where('rows.0.days.28', 'down')
        ->where('rows.0.days.0', 'none')
        ->where('rows.0.uptime', 50)
        ->where('rows.0.avg_ms', 200));
});

it('sends the latest deployment unwrapped, so the overview can read its status', function () {
    $app = Project::factory()->github()->for($this->workspace)->create();
    Deployment::factory()->queued()->for($app)->create(['commit_sha' => 'abc1234']);

    $this->actingAs($this->user)->get("/projects/{$app->public_id}")->assertInertia(fn ($page) => $page
        ->where('project.latest_deployment.status', 'queued')
        ->where('project.latest_deployment.commit_sha', 'abc1234'));

    $this->actingAs($this->user)->getJson("/api/v1/projects/{$app->public_id}")
        ->assertJsonPath('data.latest_deployment.status', 'queued');
});

it('keeps showing the live address while a newer deploy waits in the queue', function () {
    $app = Project::factory()->github()->for($this->workspace)->create();
    Deployment::factory()->for($app)->create(['url' => 'https://invoice-desk.vercel.app', 'started_at' => now()->subDay()]);
    Deployment::factory()->queued()->for($app)->create(['started_at' => now()]);

    $this->actingAs($this->user)->get("/projects/{$app->public_id}")->assertInertia(fn ($page) => $page
        ->where('project.live_url', 'https://invoice-desk.vercel.app')
        ->where('project.latest_deployment.status', 'queued'));
});
