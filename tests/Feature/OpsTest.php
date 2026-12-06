<?php

use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

it('fails the watcher when queue jobs failed lately', function () {
    $this->artisan('queue:watch-failed')->assertSuccessful();

    DB::table('failed_jobs')->insert(['uuid' => 'u1', 'connection' => 'database', 'queue' => 'default', 'payload' => '{}', 'exception' => 'x', 'failed_at' => now()]);
    Log::shouldReceive('error')->once();

    $this->artisan('queue:watch-failed')->assertFailed();
});

it('serves a sitemap and our own error page', function () {
    $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml')->assertSee('/download', false);

    config(['app.debug' => false]);
    $this->get('/no-such-page')->assertNotFound()->assertInertia(fn ($page) => $page->component('error')->where('status', 404));
});

it('hides other people\'s data behind 404 on every id route', function (string $method, string $path) {
    $mine = User::factory()->create();
    $project = Project::factory()->github()->create();
    $deployment = Deployment::factory()->for($project)->create();
    $incident = $project->incidents()->create(['title' => 'Down', 'status' => 'open', 'started_at' => now()]);

    $path = str_replace(['{project}', '{deployment}', '{incident}'], [$project->public_id, $deployment->public_id, $incident->public_id], $path);

    $this->actingAs($mine)->json($method, "/api/v1/{$path}", ['confirm' => 'x', 'environment' => 'production'])->assertNotFound();
})->with([
    ['GET', 'projects/{project}'], ['PATCH', 'projects/{project}'], ['DELETE', 'projects/{project}'],
    ['GET', 'projects/{project}/overview'], ['GET', 'projects/{project}/deployments'],
    ['POST', 'projects/{project}/deployments'], ['GET', 'projects/{project}/checks'],
    ['POST', 'projects/{project}/checks/run'], ['GET', 'projects/{project}/metrics'],
    ['GET', 'deployments/{deployment}'], ['GET', 'deployments/{deployment}/logs'],
    ['POST', 'deployments/{deployment}/cancel'], ['POST', 'deployments/{deployment}/rollback'],
    ['GET', 'incidents/{incident}'], ['POST', 'incidents/{incident}/acknowledge'], ['POST', 'incidents/{incident}/resolve'],
]);
