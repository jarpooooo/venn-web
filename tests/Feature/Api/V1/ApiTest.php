<?php

use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
});

function api(string $path): string
{
    return '/api/v1/'.ltrim($path, '/');
}

// ---- Public ----

it('reports health', function () {
    $this->getJson(api('health'))->assertOk()->assertExactJson(['data' => ['status' => 'ok'], 'meta' => []]);
});

it('registers a user', function () {
    $this->postJson(api('auth/register'), ['name' => 'Raka', 'email' => 'raka@venn.dev', 'password' => 'secret123'])
        ->assertCreated()
        ->assertJsonPath('data.verified', false)
        ->assertJsonPath('meta.next', 'verify_email');
});

it('logs in and rejects wrong credentials', function () {
    $this->postJson(api('auth/login'), ['email' => 'raka@venn.dev', 'password' => 'password'])
        ->assertOk()->assertJsonStructure(['data' => ['id', 'name', 'email'], 'meta']);

    $this->postJson(api('auth/login'), ['email' => 'raka@venn.dev', 'password' => 'nope'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'Email or password is wrong.');
});

it('verifies email code', function () {
    $this->postJson(api('auth/verify-email'), ['code' => '123456'])->assertOk()->assertJsonPath('data.verified', true);
    $this->postJson(api('auth/verify-email'), ['code' => '000000'])
        ->assertUnprocessable()->assertJsonPath('errors.code.0', 'That code is wrong.');
    $this->postJson(api('auth/verify-email'), ['code' => '12'])->assertUnprocessable()->assertJsonValidationErrors('code');
});

it('handles public auth helpers', function () {
    $this->postJson(api('auth/resend-code'))->assertNoContent();
    $this->getJson(api('auth/github/redirect'))->assertOk()->assertJsonStructure(['data' => ['redirect_url']]);
    $this->getJson(api('auth/github/callback'))->assertOk()->assertJsonStructure(['data' => ['id', 'email']]);
});

// ---- Auth required ----

it('returns 401 with error envelope when unauthenticated', function (string $method, string $path) {
    $this->json($method, api($path))->assertUnauthorized()->assertJsonStructure(['message', 'errors']);
})->with([
    ['POST', 'auth/logout'], ['GET', 'me'], ['GET', 'workspaces'], ['GET', 'projects'],
    ['GET', 'github/repos'], ['GET', 'deployments'], ['GET', 'runtimes'], ['GET', 'incidents'],
    ['GET', 'alert-rules'], ['GET', 'notification-settings'], ['GET', 'settings/account'],
]);

it('returns 200 with the right shape', function (string $path, array $structure) {
    $this->actingAs($this->user)->getJson(api($path))->assertOk()->assertJsonStructure($structure);
})->with([
    'me' => ['me', ['data' => ['user' => ['id', 'email'], 'current_workspace' => ['id', 'type']], 'meta']],
    'workspaces' => ['workspaces', ['data' => [['id', 'type', 'name']], 'meta' => ['page', 'per_page', 'total']]],
    'workspace' => ['workspaces/wsp_p3n8x1', ['data' => ['id', 'type', 'name']]],
    'projects' => ['projects?search=kasir&status=down', ['data' => [['id', 'name', 'source', 'status', 'url', 'last_check_at', 'uptime_30d']], 'meta' => ['total']]],
    'project' => ['projects/prj_a1b2c3', ['data' => ['id', 'name', 'alert_rule' => ['failed_checks_threshold']]]],
    'overview' => ['projects/prj_d4e5f6/overview', ['data' => ['status', 'latest_deployment', 'uptime', 'response_time' => ['points'], 'recent_incidents']]],
    'repos' => ['github/repos?search=venn', ['data' => [['name', 'owner', 'language', 'updated_at', 'imported']]]],
    'branches' => ['github/repos/rakapratama/kasir-app/branches', ['data' => [['name', 'default']]]],
    'deployments' => ['deployments', ['data' => [['id', 'project', 'status', 'commit']], 'meta' => ['page']]],
    'project deployments' => ['projects/prj_a1b2c3/deployments', ['data' => [['id', 'status']]]],
    'deployment' => ['deployments/dpl_q1w2e3', ['data' => ['id', 'status', 'url']]],
    'logs' => ['deployments/dpl_q1w2e3/logs?level=error', ['data' => [['id', 'timestamp', 'level', 'message']]]],
    'checks' => ['projects/prj_d4e5f6/checks?range=7d', ['data' => [['id', 'checked_at', 'ok', 'status_code']], 'meta' => ['range']]],
    'metrics' => ['projects/prj_d4e5f6/metrics?range=30d', ['data' => ['response_time', 'uptime', 'error_rate']]],
    'runtimes' => ['runtimes', ['data' => [['project', 'runtime', 'version']]]],
    'incidents' => ['incidents?status=open', ['data' => [['id', 'status', 'project']]]],
    'incident' => ['incidents/inc_x1y2z3', ['data' => ['timeline', 'affected_project', 'failed_checks', 'linked_deployment']]],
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
    'github project' => ['POST', 'projects', ['source' => 'github', 'name' => 'tugas-pbw', 'repo' => 'rakapratama/tugas-pbw', 'branch' => 'main'], 201],
    'url project' => ['POST', 'projects', ['source' => 'url', 'name' => 'campus', 'url' => 'https://kampus.ac.id', 'interval_minutes' => 5], 201],
    'update project' => ['PATCH', 'projects/prj_a1b2c3', ['interval_minutes' => 10], 200],
    'delete project' => ['DELETE', 'projects/prj_a1b2c3', [], 204],
    'deploy' => ['POST', 'projects/prj_a1b2c3/deployments', ['environment' => 'production'], 202],
    'rollback' => ['POST', 'deployments/dpl_q1w2e3/rollback', [], 202],
    'run check' => ['POST', 'projects/prj_a1b2c3/checks/run', [], 201],
    'acknowledge' => ['POST', 'incidents/inc_x1y2z3/acknowledge', [], 200],
    'resolve' => ['POST', 'incidents/inc_x1y2z3/resolve', [], 200],
    'alert rules' => ['PUT', 'alert-rules', ['failed_checks_threshold' => 3, 'interval_minutes' => 5], 200],
    'notifications' => ['PUT', 'notification-settings', ['in_app' => true, 'email' => false], 200],
    'account' => ['PATCH', 'settings/account', ['name' => 'Raka', 'email' => 'raka@venn.dev'], 200],
]);

it('returns 422 on bad input', function (string $method, string $path, array $body, array $fields) {
    $this->actingAs($this->user)->json($method, api($path), $body)
        ->assertUnprocessable()
        ->assertJsonStructure(['message', 'errors'])
        ->assertJsonValidationErrors($fields);
})->with([
    'register' => ['POST', 'auth/register', ['email' => 'x', 'password' => '1'], ['name', 'email', 'password']],
    'workspace type' => ['POST', 'workspaces', ['type' => 'company', 'name' => ''], ['type', 'name']],
    'github needs repo+branch' => ['POST', 'projects', ['source' => 'github', 'name' => 'app'], ['repo', 'branch']],
    'url needs url+interval' => ['POST', 'projects', ['source' => 'url', 'name' => 'app'], ['url', 'interval_minutes']],
    'bad interval' => ['POST', 'projects', ['source' => 'url', 'name' => 'app', 'url' => 'https://a.b', 'interval_minutes' => 7], ['interval_minutes']],
    'deploy env' => ['POST', 'projects/prj_a1b2c3/deployments', ['environment' => 'dev'], ['environment']],
    'checks range' => ['GET', 'projects/prj_a1b2c3/checks?range=1y', [], ['range']],
    'alert rules' => ['PUT', 'alert-rules', ['failed_checks_threshold' => 0], ['failed_checks_threshold', 'interval_minutes']],
    'notifications' => ['PUT', 'notification-settings', ['in_app' => 'maybe'], ['in_app', 'email']],
    'account' => ['PATCH', 'settings/account', ['email' => 'nope'], ['name', 'email']],
]);

it('returns 404 envelope for unknown ids', function () {
    $this->actingAs($this->user)->getJson(api('projects/prj_missing'))
        ->assertNotFound()->assertJsonStructure(['message', 'errors']);
});
