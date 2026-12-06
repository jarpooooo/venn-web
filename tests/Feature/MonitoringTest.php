<?php

use App\Actions\Monitoring\RunCheck;
use App\Mail\IncidentOpenedMail;
use App\Models\Incident;
use App\Models\NotificationSetting;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Support\UrlSafetyGuard;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;

beforeEach(function () {
    UrlSafetyGuard::resolveUsing(fn () => ['93.184.216.34']);
});

afterEach(fn () => UrlSafetyGuard::resolveUsing(null));

function monitoredProject(array $project = [], bool $email = true, bool $verified = true): Project
{
    $user = $verified ? User::factory()->create() : User::factory()->unverified()->create();
    NotificationSetting::create(['user_id' => $user->id, 'in_app' => true, 'email' => $email]);
    $workspace = Workspace::factory()->for($user, 'owner')->create();

    return Project::factory()->for($workspace)->create($project);
}

function runChecks(Project $project, int $times): void
{
    foreach (range(1, $times) as $_) {
        app(RunCheck::class)($project->fresh());
    }
}

it('opens one incident and emails the owner after 3 failed checks in a row', function () {
    Mail::fake();
    Http::fake(['*' => Http::response('', 500)]);
    $project = monitoredProject();

    runChecks($project, 2);
    expect(Incident::count())->toBe(0);

    runChecks($project, 3); // keeps failing: still just one incident and one email

    $incident = Incident::sole();
    expect($incident->status)->toBe('open')->and($incident->project_id)->toBe($project->id);
    Mail::assertSent(IncidentOpenedMail::class, 1);
    Mail::assertSent(IncidentOpenedMail::class, fn ($m) => $m->hasTo($project->workspace->owner->email));
});

it('does not open an incident when a success breaks the streak', function () {
    Mail::fake();
    $project = monitoredProject();

    Http::fake(['*' => Http::sequence()->push('', 500)->push('', 500)->push('ok', 200)->push('', 500)->push('', 500)]);
    runChecks($project, 5);

    expect(Incident::count())->toBe(0);
    Mail::assertNothingSent();
});

it('keeps the incident in the app but sends no email when email alerts are off or unverified', function (bool $email, bool $verified) {
    Mail::fake();
    Http::fake(['*' => Http::response('', 500)]);
    $project = monitoredProject(email: $email, verified: $verified);

    runChecks($project, 3);

    expect(Incident::count())->toBe(1);
    Mail::assertNothingSent();
})->with([[false, true], [true, false]]);

it('resolves the open incident when the site is back', function () {
    Mail::fake();
    Http::fake(['*' => Http::sequence()->push('', 500, [])->push('', 500)->push('', 500)->push('ok', 200)]);
    $project = monitoredProject();

    runChecks($project, 4);

    $incident = Incident::sole();
    expect($incident->status)->toBe('resolved')->and($incident->resolved_at)->not->toBeNull();
});

it('does not reopen an incident someone already acknowledged', function () {
    Mail::fake();
    Http::fake(['*' => Http::response('', 500)]);
    $project = monitoredProject();
    runChecks($project, 3);
    Incident::sole()->update(['status' => 'acknowledged', 'acknowledged_at' => now()]);

    runChecks($project, 3);

    expect(Incident::count())->toBe(1);
    Mail::assertSent(IncidentOpenedMail::class, 1);
});

it('uses the per-project threshold', function () {
    Mail::fake();
    Http::fake(['*' => Http::response('', 500)]);
    $project = monitoredProject(['alert_failed_checks' => 1]);

    runChecks($project, 1);

    expect(Incident::count())->toBe(1);
});

it('runs only due, unpaused projects with an address', function () {
    Http::fake(['*' => Http::response('ok', 200)]);
    $due = monitoredProject(['interval_minutes' => 5, 'last_check_at' => now()->subMinutes(6)]);
    $never = monitoredProject(['interval_minutes' => 5, 'last_check_at' => null]);
    $recent = monitoredProject(['interval_minutes' => 5, 'last_check_at' => now()->subMinutes(2)]);
    $paused = monitoredProject(['last_check_at' => null, 'monitoring_paused_at' => now()]);
    $noAddress = monitoredProject(['source' => 'github', 'url' => null, 'repo_full_name' => 'a/b', 'branch' => 'main']);

    $this->artisan('monitoring:run')->assertSuccessful();

    expect($due->checks()->count())->toBe(1)
        ->and($never->checks()->count())->toBe(1)
        ->and($recent->checks()->count())->toBe(0)
        ->and($paused->checks()->count())->toBe(0)
        ->and($noAddress->checks()->count())->toBe(0);
});

it('keeps checking the other projects when one blows up', function () {
    Http::fake(fn ($request) => $request->url() === 'https://boom.example'
        ? throw new RuntimeException('boom')
        : Http::response('ok', 200));
    $boom = monitoredProject(['url' => 'https://boom.example', 'last_check_at' => null]);
    $fine = monitoredProject(['url' => 'https://fine.example', 'last_check_at' => null]);

    $this->artisan('monitoring:run')->assertSuccessful();

    expect($fine->checks()->count())->toBe(1)->and($boom->checks()->count())->toBe(1);
});

it('is scheduled every minute', function () {
    $events = collect(app(Schedule::class)->events())
        ->filter(fn ($e) => str_contains($e->command, 'monitoring:run'));

    expect($events)->toHaveCount(1)->and($events->first()->expression)->toBe('* * * * *');
});

it('builds metrics from stored checks', function () {
    $user = User::factory()->create();
    $project = Project::factory()->for(Workspace::factory()->for($user, 'owner'))->create(['source' => 'url']);
    $project->checks()->create(['ok' => true, 'status_code' => 200, 'response_ms' => 100, 'checked_at' => now()->subMinutes(10)]);
    $project->checks()->create(['ok' => true, 'status_code' => 200, 'response_ms' => 300, 'checked_at' => now()->subMinutes(8)]);
    $project->checks()->create(['ok' => false, 'status_code' => 502, 'response_ms' => null, 'checked_at' => now()->subMinutes(5)]);

    $this->actingAs($user)->getJson("/api/v1/projects/{$project->public_id}/metrics?range=24h")
        ->assertOk()
        ->assertJsonPath('meta.checks', 3)
        ->assertJsonPath('meta.avg_response_ms', 200)
        ->assertJsonPath('meta.uptime', 66.67)
        ->assertJsonPath('meta.error_rate', 33.33);
});
