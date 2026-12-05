<?php

use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Http::fake(); // URL checks (RespondingUrl, RunCheck) never leave the test.
    $this->user = User::factory()->create();

    // Real records with known ids, owned by this user.
    $workspace = Workspace::factory()->for($this->user, 'owner')->create(['public_id' => 'wsp_p3n8x1', 'slug' => 'raka']);
    $app = Project::factory()->github()->for($workspace)->create(['public_id' => 'prj_a1b2c3', 'name' => 'kasir-app']);
    $site = Project::factory()->for($workspace)->create(['public_id' => 'prj_d4e5f6', 'name' => 'campus', 'url' => 'https://93.184.216.34']);
    $deploy = Deployment::factory()->for($app)->create(['public_id' => 'dpl_q1w2e3', 'url' => 'https://93.184.216.34']);
    $deploy->logs()->create(['level' => 'error', 'message' => 'Build failed', 'logged_at' => now()]);
    $site->checks()->create(['ok' => false, 'status_code' => 502, 'checked_at' => now()->subHour()]);
    $site->incidents()->forceCreate(['public_id' => 'inc_x1y2z3', 'project_id' => $site->id, 'title' => 'campus is down', 'status' => 'open', 'started_at' => now()->subHours(2)]);
});

function api(string $path): string
{
    return '/api/v1/'.ltrim($path, '/');
}

// ---- Public ----

it('reports health', function () {
    $this->getJson(api('health'))->assertOk()->assertExactJson(['data' => ['status' => 'ok'], 'meta' => []]);
});

it('handles github placeholders', function () {
    $this->getJson(api('auth/github/redirect'))->assertOk()->assertJsonStructure(['data' => ['redirect_url']]);
    $this->getJson(api('auth/github/callback'))->assertOk()->assertJsonStructure(['data' => ['id', 'email']]);
});

// ---- Auth required ----

it('returns 401 with error envelope when unauthenticated', function (string $method, string $path) {
    $this->json($method, api($path))->assertUnauthorized()->assertJsonStructure(['message', 'errors']);
})->with([
    ['POST', 'auth/logout'], ['POST', 'auth/verify-email'], ['POST', 'auth/resend-code'], ['GET', 'me'], ['GET', 'workspaces'], ['GET', 'projects'],
    ['GET', 'github/repos'], ['GET', 'deployments'], ['GET', 'runtimes'], ['GET', 'incidents'], ['GET', 'usage'],
    ['GET', 'alert-rules'], ['GET', 'notification-settings'], ['GET', 'settings/account'],
]);

it('returns 200 with the right shape', function (string $path, array $structure) {
    $this->actingAs($this->user)->getJson(api($path))->assertOk()->assertJsonStructure($structure);
})->with([
    'workspaces' => ['workspaces', ['data' => [['id', 'type', 'name']], 'meta' => ['page', 'per_page', 'total']]],
    'workspace' => ['workspaces/wsp_p3n8x1', ['data' => ['id', 'type', 'name']]],
    'projects' => ['projects?search=kasir', ['data' => [['id', 'name', 'source', 'state', 'url', 'last_check_at', 'monitoring']], 'meta' => ['total']]],
    'project' => ['projects/prj_a1b2c3', ['data' => ['id', 'name', 'state', 'monitoring' => ['alert_failed_checks', 'paused']]]],
    'overview' => ['projects/prj_d4e5f6/overview', ['data' => ['project', 'latest_deployment', 'recent_checks', 'recent_incidents']]],
    'repos' => ['github/repos?search=recipe', ['data' => [['name', 'owner', 'language', 'updated_at', 'imported', 'supported']]]],
    'branches' => ['github/repos/venn-demo/recipe-box/branches', ['data' => [['name', 'default']]]],
    'deployments' => ['deployments', ['data' => [['id', 'project', 'status', 'branch']], 'meta' => ['page']]],
    'project deployments' => ['projects/prj_a1b2c3/deployments', ['data' => [['id', 'status']]]],
    'deployment' => ['deployments/dpl_q1w2e3', ['data' => ['id', 'status', 'url']]],
    'logs' => ['deployments/dpl_q1w2e3/logs?level=error', ['data' => [['id', 'timestamp', 'level', 'message']]]],
    'checks' => ['projects/prj_d4e5f6/checks?range=7d', ['data' => [['id', 'checked_at', 'ok', 'status_code']], 'meta' => ['range']]],
    'metrics' => ['projects/prj_d4e5f6/metrics?range=30d', ['data' => ['response_time', 'uptime', 'error_rate'], 'meta' => ['sample']]],
    'runtimes' => ['runtimes', ['data' => [['project', 'runtime', 'version']]]],
    'usage' => ['usage', ['data' => ['projects' => ['used', 'limit'], 'deploys' => ['used', 'limit', 'resets_at'], 'fast_checks']]],
    'incidents' => ['incidents?status=open', ['data' => [['id', 'status', 'project']]]],
    'incident' => ['incidents/inc_x1y2z3', ['data' => ['id', 'title', 'failed_checks', 'linked_deployment']]],
    'alert rules' => ['alert-rules', ['data' => ['failed_checks_threshold', 'interval_minutes']]],
    'notifications' => ['notification-settings', ['data' => ['in_app', 'email']]],
    'account' => ['settings/account', ['data' => ['id', 'name', 'email']]],
]);

it('accepts valid writes', function (string $method, string $path, array $body, int $status) {
    $this->actingAs($this->user)->json($method, api($path), $body)->assertStatus($status);
})->with([
    'logout' => ['POST', 'auth/logout', [], 204],
    'create workspace' => ['POST', 'workspaces', ['type' => 'team', 'name' => 'Kelompok 3'], 201],
    'rename workspace' => ['PATCH', 'workspaces/wsp_p3n8x1', ['name' => 'Raka'], 200],
    'github project' => ['POST', 'projects', ['source' => 'github', 'name' => 'tugas-pbw', 'repo' => 'venn-demo/tugas-pbw', 'branch' => 'main'], 201],
    'url project' => ['POST', 'projects', ['source' => 'url', 'name' => 'campus two', 'url' => 'https://93.184.216.34', 'interval_minutes' => 5], 201],
    'update project' => ['PATCH', 'projects/prj_a1b2c3', ['interval_minutes' => 10], 200],
    'delete project' => ['DELETE', 'projects/prj_a1b2c3', ['confirm' => 'kasir-app'], 204],
    'deploy' => ['POST', 'projects/prj_a1b2c3/deployments', ['environment' => 'production'], 202],
    'rollback' => ['POST', 'deployments/dpl_q1w2e3/rollback', [], 202],
    'run check' => ['POST', 'projects/prj_d4e5f6/checks/run', [], 201],
    'acknowledge' => ['POST', 'incidents/inc_x1y2z3/acknowledge', [], 200],
    'resolve' => ['POST', 'incidents/inc_x1y2z3/resolve', [], 200],
    'alert rules' => ['PUT', 'alert-rules', ['failed_checks_threshold' => 3, 'interval_minutes' => 5], 200],
    'notifications' => ['PUT', 'notification-settings', ['in_app' => true, 'email' => false], 200],
    'account' => ['PATCH', 'settings/account', ['name' => 'Raka', 'email' => 'raka@venn.dev', 'current_password' => 'password'], 200],
]);

it('returns 422 on bad input', function (string $method, string $path, array $body, array $fields) {
    $this->actingAs($this->user)->json($method, api($path), $body)
        ->assertUnprocessable()
        ->assertJsonStructure(['message', 'errors'])
        ->assertJsonValidationErrors($fields);
})->with([
    'workspace type' => ['POST', 'workspaces', ['type' => 'company', 'name' => ''], ['type', 'name']],
    'github needs repo+branch' => ['POST', 'projects', ['source' => 'github', 'name' => 'app'], ['repo', 'branch']],
    'url needs url+interval' => ['POST', 'projects', ['source' => 'url', 'name' => 'app'], ['url', 'interval_minutes']],
    'bad interval' => ['POST', 'projects', ['source' => 'url', 'name' => 'app', 'url' => 'https://a.b', 'interval_minutes' => 7], ['interval_minutes']],
    'deploy env' => ['POST', 'projects/prj_a1b2c3/deployments', ['environment' => 'dev'], ['environment']],
    'checks range' => ['GET', 'projects/prj_a1b2c3/checks?range=1y', [], ['range']],
    'alert rules' => ['PUT', 'alert-rules', ['failed_checks_threshold' => 0], ['failed_checks_threshold']],
    'notifications' => ['PUT', 'notification-settings', ['in_app' => 'maybe'], ['in_app', 'email']],
    'account' => ['PATCH', 'settings/account', ['email' => 'nope'], ['name', 'email']],
    'delete confirm' => ['DELETE', 'projects/prj_a1b2c3', [], ['confirm']],
]);

it('returns 404 envelope for unknown ids', function () {
    $this->actingAs($this->user)->getJson(api('projects/prj_missing'))
        ->assertNotFound()->assertJsonStructure(['message', 'errors']);
});
