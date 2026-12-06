<?php

use App\Models\Deployment;
use App\Models\Project;
use App\Models\Report;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Mail;

it('switches the current workspace and ignores other people\'s', function () {
    $user = User::factory()->create();
    $personal = Workspace::factory()->for($user, 'owner')->create(['type' => 'personal']);
    $team = Workspace::factory()->for($user, 'owner')->create(['type' => 'team']);
    $foreign = Workspace::factory()->create();

    expect($user->currentWorkspace()->id)->toBe($personal->id);

    $this->actingAs($user)->putJson('/api/v1/me/workspace', ['workspace' => $team->public_id])->assertOk();
    expect($user->fresh()->currentWorkspace()->id)->toBe($team->id);

    $this->actingAs($user)->putJson('/api/v1/me/workspace', ['workspace' => $foreign->public_id])->assertNotFound();
});

it('stores a report and links it to the project by address', function () {
    Mail::fake();
    $project = Project::factory()->github()->create();
    Deployment::factory()->for($project)->create(['status' => 'ready', 'url' => 'https://bad-site.vercel.app']);

    $this->postJson('/api/v1/reports', ['url' => 'https://bad-site.vercel.app/login', 'reason' => 'phishing'])
        ->assertCreated();

    expect(Report::sole())->project_id->toBe($project->id)->reason->toBe('phishing');
});
