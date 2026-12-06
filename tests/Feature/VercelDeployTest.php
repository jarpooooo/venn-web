<?php

use App\Actions\Deploy\CheckDeployment;
use App\Actions\Deploy\StartDeployment;
use App\Jobs\PollDeployment;
use App\Jobs\RunDeployment;
use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Services\Vercel;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;

beforeEach(function () {
    config(['services.vercel.token' => 'vtok', 'services.vercel.team_id' => null]);
});

/** A repo zip as GitHub serves it: one top folder, then the files. */
function repoZip(array $files): string
{
    $path = tempnam(sys_get_temp_dir(), 'zip');
    $zip = new ZipArchive;
    $zip->open($path, ZipArchive::OVERWRITE);
    foreach ($files as $name => $contents) {
        $zip->addFromString('devcat-site-abc1234/'.$name, $contents);
    }
    $zip->close();
    $bytes = file_get_contents($path);
    unlink($path);

    return $bytes;
}

function queuedDeployment(array $attributes = []): Deployment
{
    $user = User::factory()->create();
    $workspace = Workspace::factory()->for($user, 'owner')->create();
    $project = Project::factory()->github()->for($workspace)->create(['repo_full_name' => 'devcat/site', 'branch' => 'main']);

    return Deployment::factory()->queued()->for($project)->create([...['branch' => 'main', 'commit_sha' => null, 'triggered_by' => $user->id], ...$attributes]);
}

function fakeGithubAndVercel(array $files = ['index.html' => '<h1>hi</h1>', 'css/app.css' => 'body{}'], array $vercel = []): void
{
    Http::fake($vercel + [
        'api.github.com/repos/devcat/site/commits/*' => Http::response(['sha' => 'abc1234def5678abc1234def5678abc1234def56']),
        'api.github.com/repos/devcat/site/zipball/*' => Http::response(repoZip($files)),
        'api.vercel.com/v2/files*' => Http::response(['urls' => []]),
        'api.vercel.com/v13/deployments?*' => Http::response(['id' => 'dpl_v1', 'url' => 'venn-prj-x-abc.vercel.app', 'readyState' => 'QUEUED', 'projectId' => 'prj_vercel1']),
        'api.vercel.com/v9/projects/*' => Http::response([]),
    ]);
}

it('uploads the repo files and starts the Vercel deployment', function () {
    Queue::fake();
    fakeGithubAndVercel();
    $deployment = queuedDeployment();

    $name = Str::slug($deployment->project->name).'-'.$deployment->project->workspace->slug;

    app(StartDeployment::class)($deployment);

    $deployment->refresh();
    expect($deployment->status)->toBe('building')
        ->and($deployment->vercel_deployment_id)->toBe('dpl_v1')
        ->and($deployment->commit_sha)->toBe('abc1234')
        ->and($deployment->project->vercel_project_id)->toBe('prj_vercel1');
    Queue::assertPushed(PollDeployment::class);

    Http::assertSent(fn ($r) => str_contains($r->url(), 'api.vercel.com/v2/files') && $r->hasHeader('x-vercel-digest', sha1('<h1>hi</h1>')) && $r->hasHeader('Authorization', 'Bearer vtok'));
    Http::assertSent(function ($r) use ($name) {
        if (! str_contains($r->url(), 'api.vercel.com/v13/deployments')) {
            return false;
        }

        return $r['target'] === 'production'
            && $r['name'] === $name
            && collect($r['files'])->pluck('file')->sort()->values()->all() === ['css/app.css', 'index.html'];
    });
});

it('deploys the exact commit when one is set (rollback)', function () {
    Queue::fake();
    fakeGithubAndVercel();

    app(StartDeployment::class)(queuedDeployment(['commit_sha' => '9f21e0c']));

    Http::assertSent(fn ($r) => str_contains($r->url(), '/commits/9f21e0c'));
});

it('leaves out .git, node_modules and unsafe paths', function () {
    Queue::fake();
    fakeGithubAndVercel(['index.html' => 'ok', '.git/config' => 'x', 'node_modules/a/index.js' => 'x', 'src/../../evil.txt' => 'x']);

    app(StartDeployment::class)(queuedDeployment());

    Http::assertSent(fn ($r) => str_contains($r->url(), 'v13/deployments') && collect($r['files'])->pluck('file')->all() === ['index.html']);
});

it('marks the deploy failed with a clear log when the repo is not public', function () {
    Queue::fake();
    Http::fake(['api.github.com/*' => Http::response(['message' => 'Not Found'], 404)]);
    $deployment = queuedDeployment();

    app(StartDeployment::class)($deployment);

    $deployment->refresh();
    expect($deployment->status)->toBe('failed')->and($deployment->finished_at)->not->toBeNull();
    expect($deployment->logs()->where('level', 'error')->value('message'))->toBe("We couldn't find that public repository or branch.");
    Queue::assertNothingPushed();
});

it('refuses repos with too many files', function () {
    Queue::fake();
    fakeGithubAndVercel(collect(range(1, 1600))->mapWithKeys(fn ($i) => ["f{$i}.txt" => 'x'])->all());
    $deployment = queuedDeployment();

    app(StartDeployment::class)($deployment);

    expect($deployment->refresh()->status)->toBe('failed')
        ->and($deployment->logs()->where('level', 'error')->value('message'))->toContain('too big');
});

it('fails clearly when Vercel is not configured or rejects the upload', function () {
    Queue::fake();
    config(['services.vercel.token' => null]);
    $a = queuedDeployment();
    app(StartDeployment::class)($a);
    expect($a->refresh()->status)->toBe('failed')
        ->and($a->logs()->value('message'))->toBe('Deploys are not set up on this server yet.');

    config(['services.vercel.token' => 'vtok']);
    fakeGithubAndVercel(vercel: ['api.vercel.com/v2/files*' => Http::response(['error' => []], 500)]);
    $b = queuedDeployment();
    app(StartDeployment::class)($b);
    expect($b->refresh()->status)->toBe('failed')
        ->and($b->logs()->where('level', 'error')->value('message'))->toBe('Vercel did not accept the deploy. Try again.');
});

it('does nothing for a deployment that is gone or already started', function () {
    Queue::fake();
    Http::fake();
    $deployment = queuedDeployment(['status' => 'building']);

    app(StartDeployment::class)($deployment);
    (new RunDeployment(999999))->handle(app(StartDeployment::class));

    Http::assertNothingSent();
});

it('marks the deploy ready with the live address and build logs', function () {
    Queue::fake();
    $deployment = queuedDeployment(['status' => 'building', 'vercel_deployment_id' => 'dpl_v1']);
    Http::fake([
        'api.vercel.com/v13/deployments/dpl_v1*' => Http::response(['readyState' => 'READY', 'url' => 'venn-prj-x-abc.vercel.app', 'alias' => ['venn-prj-x.vercel.app', 'venn-prj-x-git-main.vercel.app']]),
        'api.vercel.com/v3/deployments/dpl_v1/events*' => Http::response([
            ['type' => 'stdout', 'created' => 1, 'payload' => ['text' => 'Running "npm run build"']],
            ['type' => 'stderr', 'created' => 2, 'payload' => ['text' => 'npm WARN deprecated x']],
            ['type' => 'command', 'created' => 3, 'payload' => []],
        ]),
    ]);

    app(CheckDeployment::class)($deployment, time() + 600);

    $deployment->refresh();
    expect($deployment->status)->toBe('ready')
        ->and($deployment->url)->toBe('https://venn-prj-x.vercel.app')
        ->and($deployment->finished_at)->not->toBeNull()
        ->and($deployment->logs()->pluck('level')->all())->toBe(['info', 'warn', 'info']);
    Queue::assertNothingPushed();
});

it('keeps polling while building and gives up at the deadline', function () {
    Queue::fake();
    $deployment = queuedDeployment(['status' => 'building', 'vercel_deployment_id' => 'dpl_v1']);
    Http::fake(['api.vercel.com/v13/deployments/dpl_v1*' => Http::response(['readyState' => 'BUILDING'])]);

    app(CheckDeployment::class)($deployment, time() + 600);
    Queue::assertPushed(PollDeployment::class, 1);
    expect($deployment->refresh()->status)->toBe('building');

    app(CheckDeployment::class)($deployment, time() - 1);
    expect($deployment->refresh()->status)->toBe('failed')
        ->and($deployment->logs()->where('level', 'error')->value('message'))->toBe('The build took too long, so Venn stopped waiting.');
});

it('marks the deploy failed when the Vercel build errors', function () {
    Queue::fake();
    $deployment = queuedDeployment(['status' => 'building', 'vercel_deployment_id' => 'dpl_v1']);
    Http::fake([
        'api.vercel.com/v13/deployments/dpl_v1*' => Http::response(['readyState' => 'ERROR', 'errorMessage' => 'Command "npm run build" exited with 1']),
        'api.vercel.com/v3/deployments/dpl_v1/events*' => Http::response([['type' => 'stderr', 'created' => 1, 'payload' => ['text' => 'Error: Cannot find module x']]]),
    ]);

    app(CheckDeployment::class)($deployment, time() + 600);

    expect($deployment->refresh()->status)->toBe('failed')
        ->and($deployment->url)->toBeNull()
        ->and($deployment->logs()->where('level', 'error')->pluck('message')->all())
        ->toContain('Error: Cannot find module x', 'Command "npm run build" exited with 1');
});

it('starts the job when a user presses Deploy', function () {
    Queue::fake();
    $user = User::factory()->create();
    $workspace = Workspace::factory()->for($user, 'owner')->create();
    $project = Project::factory()->github()->for($workspace)->create();

    $response = $this->actingAs($user)->postJson("/api/v1/projects/{$project->public_id}/deployments", ['environment' => 'production'])
        ->assertStatus(202)->assertJsonPath('data.status', 'queued');

    Queue::assertPushed(RunDeployment::class, fn ($job) => $job->deploymentId === Deployment::sole()->id);
});

it('does not start a job for a rollback target that is not live', function () {
    Queue::fake();
    $deployment = queuedDeployment(['status' => 'failed']);

    $this->actingAs($deployment->project->workspace->owner)->postJson("/api/v1/deployments/{$deployment->public_id}/rollback")->assertStatus(409);

    Queue::assertNothingPushed();
});

it('names the Vercel project after the project and its workspace', function () {
    $project = queuedDeployment()->project;
    $project->update(['name' => 'Slicing Component']);

    expect(Vercel::preferredName($project->fresh()))->toBe('slicing-component-'.$project->workspace->slug);
});

it('adds a random suffix when that Vercel name is already taken', function () {
    Queue::fake();
    fakeGithubAndVercel(vercel: [
        'api.vercel.com/v9/projects/*' => Http::response(['id' => 'prj_someone_else', 'name' => 'x']),
    ]);
    $deployment = queuedDeployment();
    $preferred = Vercel::preferredName($deployment->project);

    app(StartDeployment::class)($deployment);

    Http::assertSent(fn ($r) => str_contains($r->url(), 'v13/deployments') && $r['name'] !== $preferred && str_starts_with($r['name'], $preferred.'-') && strlen($r['name']) === strlen($preferred) + 5);
});

it('keeps the Vercel project name it already has', function () {
    Queue::fake();
    $deployment = queuedDeployment();
    $deployment->project->update(['vercel_project_id' => 'prj_vercel1']);
    fakeGithubAndVercel(vercel: ['api.vercel.com/v9/projects/prj_vercel1*' => Http::response(['id' => 'prj_vercel1', 'name' => 'my-chosen-name'])]);

    app(StartDeployment::class)($deployment);

    Http::assertSent(fn ($r) => str_contains($r->url(), 'v13/deployments') && $r['name'] === 'my-chosen-name');
    Http::assertNotSent(fn ($r) => $r->method() === 'PATCH' && str_contains($r->url(), '/v9/projects/prj_vercel1') && isset($r['name']));
});

it('renames an old random-named Vercel project to the readable name', function () {
    Queue::fake();
    $deployment = queuedDeployment();
    $deployment->project->update(['vercel_project_id' => 'prj_vercel1']);
    $preferred = Vercel::preferredName($deployment->project);
    fakeGithubAndVercel(vercel: [
        // order matters: the exact name lookup must come before the id lookup
        'api.vercel.com/v9/projects/'.$preferred.'*' => Http::response(['error' => ['code' => 'not_found']], 404),
        'api.vercel.com/v9/projects/prj_vercel1*' => Http::sequence()
            ->push(['id' => 'prj_vercel1', 'name' => 'venn-prj-old123'])
            ->push(['id' => 'prj_vercel1', 'name' => $preferred]),
    ]);

    app(StartDeployment::class)($deployment);

    Http::assertSent(fn ($r) => $r->method() === 'PATCH' && str_contains($r->url(), '/v9/projects/prj_vercel1') && ($r['name'] ?? null) === $preferred);
    Http::assertSent(fn ($r) => str_contains($r->url(), 'v13/deployments') && $r['name'] === $preferred);
});

it('removes the Vercel project when a Venn project is deleted', function () {
    Http::fake(['api.vercel.com/*' => Http::response('', 204)]);
    $user = User::factory()->create();
    $workspace = Workspace::factory()->for($user, 'owner')->create();
    $project = Project::factory()->github()->for($workspace)->create(['vercel_project_id' => 'prj_vercel1']);

    $this->actingAs($user)->deleteJson("/api/v1/projects/{$project->public_id}", ['confirm' => $project->name])->assertNoContent();

    expect(Project::count())->toBe(0);
    Http::assertSent(fn ($r) => $r->method() === 'DELETE' && str_contains($r->url(), '/v9/projects/prj_vercel1'));
});

it('still deletes the Venn project when Vercel fails', function () {
    Http::fake(['api.vercel.com/*' => Http::response('boom', 500)]);
    $user = User::factory()->create();
    $workspace = Workspace::factory()->for($user, 'owner')->create();
    $project = Project::factory()->github()->for($workspace)->create(['vercel_project_id' => 'prj_vercel2']);

    $this->actingAs($user)->deleteJson("/api/v1/projects/{$project->public_id}", ['confirm' => $project->name])->assertNoContent();

    expect(Project::count())->toBe(0);
});

it('reads the Node version from package.json engines', function (?string $engines, ?string $expected) {
    Queue::fake();
    $json = json_encode($engines === null ? ['name' => 'x'] : ['engines' => ['node' => $engines]]);
    fakeGithubAndVercel(['index.html' => 'ok', 'package.json' => $json]);
    $deployment = queuedDeployment();

    app(StartDeployment::class)($deployment);

    expect($deployment->project->fresh()->node_version)->toBe($expected);
})->with([['20.x', '20.x'], ['>=18', '18.x'], ['^22.1.0', '22.x'], ['14', null], [null, null]]);

it('cancels a deploy that is building and keeps its logs', function () {
    Http::fake(['api.vercel.com/*' => Http::response('', 200)]);
    $deployment = queuedDeployment(['status' => 'building', 'vercel_deployment_id' => 'dpl_b1']);

    $this->actingAs($deployment->project->workspace->owner)->postJson("/api/v1/deployments/{$deployment->public_id}/cancel")->assertNoContent();

    expect($deployment->fresh()->status)->toBe('failed')
        ->and($deployment->logs()->value('message'))->toBe('Cancelled by you.');
    Http::assertSent(fn ($r) => $r->method() === 'PATCH' && str_contains($r->url(), '/v12/deployments/dpl_b1/cancel'));
});
