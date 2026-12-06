<?php

use App\Models\Check;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    config(['services.vercel.token' => 'vtok', 'services.vercel.team_id' => null]);
    Http::fake(['api.vercel.com/*' => Http::response('', 204)]);
});

function ownerWithProject(string $type = 'team'): array
{
    $user = User::factory()->create();
    $workspace = Workspace::factory()->for($user, 'owner')->create(['type' => $type, 'name' => 'Acme']);
    $project = Project::factory()->github()->for($workspace)->create(['vercel_project_id' => 'prj_gone1']);

    return [$user, $workspace, $project];
}

it('removes Vercel projects when the account is deleted', function () {
    [$user] = ownerWithProject('personal');

    $this->actingAs($user)->deleteJson('/api/v1/settings/account', ['confirm' => $user->email, 'current_password' => 'password'])->assertNoContent();

    Http::assertSent(fn ($r) => $r->method() === 'DELETE' && str_contains($r->url(), '/v9/projects/prj_gone1'));
    expect(Project::count())->toBe(0);
});

it('deletes a team workspace with its Vercel projects', function () {
    [$user, $workspace] = ownerWithProject();

    $this->actingAs($user)->deleteJson("/api/v1/workspaces/{$workspace->public_id}", ['confirm' => 'Acme'])->assertNoContent();

    Http::assertSent(fn ($r) => $r->method() === 'DELETE' && str_contains($r->url(), 'prj_gone1'));
    expect(Workspace::count())->toBe(0)->and(Project::count())->toBe(0);
});

it('needs the exact name to delete a workspace', function () {
    [$user, $workspace] = ownerWithProject();

    $this->actingAs($user)->deleteJson("/api/v1/workspaces/{$workspace->public_id}", ['confirm' => 'acme'])->assertUnprocessable();
    expect(Workspace::count())->toBe(1);
});

it('keeps the personal workspace and hides other people\'s workspaces', function () {
    [$user, $personal] = ownerWithProject('personal');
    [, $other] = ownerWithProject();

    $this->actingAs($user)->deleteJson("/api/v1/workspaces/{$personal->public_id}", ['confirm' => 'Acme'])->assertStatus(409);
    $this->actingAs($user)->deleteJson("/api/v1/workspaces/{$other->public_id}", ['confirm' => 'Acme'])->assertNotFound();
});

it('prunes checks older than the longest chart range', function () {
    [, , $project] = ownerWithProject();
    $old = $project->checks()->create(['ok' => true, 'status_code' => 200, 'response_ms' => 100, 'checked_at' => now()->subDays(Check::KEEP_DAYS + 1)]);
    $new = $project->checks()->create(['ok' => true, 'status_code' => 200, 'response_ms' => 100, 'checked_at' => now()->subDays(29)]);

    $this->artisan('model:prune', ['--model' => Check::class])->assertSuccessful();

    expect(Check::pluck('id')->all())->toBe([$new->id])->and(Check::find($old->id))->toBeNull();
});

it('throttles on-demand checks', function () {
    [$user, , $project] = ownerWithProject();
    $project->update(['source' => 'url', 'url' => 'https://example.com']);

    foreach (range(1, 10) as $i) {
        $this->actingAs($user)->postJson("/api/v1/projects/{$project->public_id}/checks/run");
    }

    $this->actingAs($user)->postJson("/api/v1/projects/{$project->public_id}/checks/run")->assertStatus(429);
});

it('exports a workspace as a JSON file, only to its owner', function () {
    [$user, $workspace] = ownerWithProject();
    [, $other] = ownerWithProject();

    $response = $this->actingAs($user)->get("/api/v1/workspaces/{$workspace->public_id}/export")->assertOk()
        ->assertDownload("venn-{$workspace->slug}.json");

    $json = json_decode($response->streamedContent(), true);
    expect($json['workspace']['id'])->toBe($workspace->public_id)->and($json['projects'])->toHaveCount(1)
        ->and(json_encode($json))->not->toContain('prj_gone1');

    $this->actingAs($user)->get("/api/v1/workspaces/{$other->public_id}/export")->assertNotFound();
});
