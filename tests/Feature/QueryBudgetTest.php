<?php

use App\Models\Check;
use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\DB;

/** Seeds a busy workspace: 5 projects, 40 deploys each, 2000 checks each, incidents. */
function busyUser(): User
{
    $user = User::factory()->create();
    $workspace = Workspace::factory()->for($user, 'owner')->create();
    $now = now();

    foreach (range(1, 5) as $i) {
        $project = Project::factory()->github()->for($workspace)->create(['name' => "site-{$i}"]);
        Deployment::factory()->count(40)->for($project)->create(['status' => 'ready', 'url' => "https://site-{$i}.vercel.app", 'triggered_by' => $user->id]);
        $rows = [];
        foreach (range(0, 1999) as $m) {
            $rows[] = ['public_id' => 'chk_'.$i.'x'.$m, 'project_id' => $project->id, 'ok' => $m % 50 !== 0, 'status_code' => 200, 'response_ms' => 100 + $m % 90, 'checked_at' => $now->copy()->subMinutes($m * 10), 'created_at' => $now, 'updated_at' => $now];
        }
        foreach (array_chunk($rows, 500) as $chunk) {
            Check::insert($chunk);
        }
        $project->incidents()->create(['title' => 'Down', 'status' => 'resolved', 'started_at' => $now->copy()->subDays(2), 'resolved_at' => $now->copy()->subDays(2)->addMinutes(9)]);
    }

    return $user;
}

/** Counts the queries one request runs. */
function queriesFor(User $user, string $url, bool $json = true): int
{
    DB::flushQueryLog();
    DB::enableQueryLog();
    $json ? test()->actingAs($user->fresh())->getJson($url)->assertOk() : test()->actingAs($user->fresh())->get($url)->assertOk();
    $count = count(DB::getQueryLog());
    DB::disableQueryLog();

    return $count;
}

// Budgets sit just above today's counts. A new N+1 (one query per project or deploy) breaks them.
it('keeps queries per request within budget on a busy workspace', function (string $url, int $budget, bool $json) {
    $user = busyUser();
    $project = Project::first();
    $url = str_replace('{p}', $project->public_id, $url);

    expect(queriesFor($user, $url, $json))->toBeLessThanOrEqual($budget);
})->with([
    ['/api/v1/projects', 4, true], ['/api/v1/deployments', 4, true], ['/api/v1/incidents', 3, true],
    ['/api/v1/projects/{p}/overview', 7, true], ['/api/v1/projects/{p}/metrics?range=30d', 3, true],
    ['/projects', 16, false], ['/deployments', 11, false], ['/alerts', 10, false], ['/projects/{p}', 13, false],
]);

it('builds 30-day metrics from 10k checks without loading models', function () {
    $user = busyUser();
    $project = Project::first();

    $start = microtime(true);
    test()->actingAs($user)->getJson("/api/v1/projects/{$project->public_id}/metrics?range=30d")->assertOk();

    // Was ~250 ms with models; plain rows stay far below this on any machine.
    expect((microtime(true) - $start) * 1000)->toBeLessThan(150);
});
