<?php

use App\Mail\ProjectTakenDownMail;
use App\Models\Project;
use App\Models\Report;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Mail;

function adminUser(): User
{
    $admin = User::factory()->create();
    $admin->forceFill(['is_admin' => true])->save();

    return $admin;
}

function reportedProject(): array
{
    $owner = User::factory()->create(['name' => 'Tono Hartanto']);
    $workspace = Workspace::factory()->for($owner, 'owner')->create();
    $project = Project::factory()->github()->for($workspace)->create(['name' => 'bank-login-check']);
    $report = Report::create(['project_id' => $project->id, 'url' => 'https://bank-login-check.vercel.app', 'reason' => 'phishing', 'details' => 'Fake bank page.', 'email' => 'sari@example.com']);

    return [$owner, $project, $report];
}

it('hides the admin panel from everyone but admins', function () {
    $this->get('/admin/users')->assertRedirect('/login');
    $this->actingAs(User::factory()->create())->get('/admin/users')->assertNotFound();
    $this->actingAs(User::factory()->unverified()->create())->get('/admin/reports')->assertRedirect();
});

it('lists users, imports and reports for an admin', function () {
    [, , $report] = reportedProject();
    $this->actingAs(adminUser());

    $this->get('/admin/users?q=Tono')->assertInertia(fn ($p) => $p->component('admin/users')->has('users.data', 1));
    $this->get('/admin/imports?source=github')->assertInertia(fn ($p) => $p->component('admin/imports')->has('projects.data', 1));
    $this->get('/admin/reports?status=received')->assertInertia(fn ($p) => $p
        ->component('admin/reports')->where('counts.received', 1)->has('reports.data', 1));
    $this->get("/admin/reports/{$report->public_id}")->assertInertia(fn ($p) => $p
        ->component('admin/report')->where('project.owner.name', 'Tono Hartanto'));
});

it('takes a project down, emails the owner, and restores it', function () {
    Mail::fake();
    [$owner, $project, $report] = reportedProject();
    $this->actingAs(adminUser());

    $this->post("/admin/reports/{$report->public_id}/take-down", ['note' => 'Fake sign-in.', 'email_owner' => true])
        ->assertRedirect()->assertSessionHas('status', 'Project suspended. The owner was emailed.');

    expect($project->fresh())->suspended_at->not->toBeNull()->monitoring_paused_at->not->toBeNull();
    expect($report->fresh())->status->toBe('taken_down')->review_note->toBe('Fake sign-in.');
    Mail::assertSent(ProjectTakenDownMail::class, fn ($m) => $m->hasTo($owner->email));

    $this->actingAs($owner)->postJson("/api/v1/projects/{$project->public_id}/deployments", ['environment' => 'production'])
        ->assertStatus(422)->assertJsonPath('code', 'suspended');

    $this->actingAs(adminUser())->post("/admin/reports/{$report->public_id}/restore")->assertRedirect();
    expect($project->fresh())->suspended_at->toBeNull();
    expect($report->fresh()->status)->toBe('in_review');
});

it('dismisses a report without touching the project', function () {
    [, $project, $report] = reportedProject();

    $this->actingAs(adminUser())->post("/admin/reports/{$report->public_id}/dismiss")->assertRedirect();

    expect($report->fresh()->status)->toBe('dismissed');
    expect($project->fresh()->suspended_at)->toBeNull();
});

it('refuses to take down a report that is not linked to a project', function () {
    $report = Report::create(['url' => 'https://elsewhere.example', 'reason' => 'spam']);

    $this->actingAs(adminUser())->post("/admin/reports/{$report->public_id}/take-down")->assertSessionHasErrors('report');
    expect($report->fresh()->status)->toBe('received');
});

it('lets only existing users become admins from the command line', function () {
    $user = User::factory()->create();

    $this->artisan('venn:admin', ['email' => $user->email])->assertSuccessful();
    expect($user->fresh()->is_admin)->toBeTrue();

    $this->artisan('venn:admin', ['email' => 'nobody@example.com'])->assertFailed();
});
