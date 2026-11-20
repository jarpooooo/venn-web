<?php

use App\Mail\ProjectReportMail;
use App\Mail\VerificationCodeMail;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Mail;

beforeEach(function () {
    $this->user = User::factory()->create(['email' => 'raka@venn.dev']);
    $this->workspace = $this->user->workspaces()->create(['type' => 'personal', 'name' => 'Raka', 'slug' => 'raka']);
});

it('renames a workspace and its URL', function () {
    $this->actingAs($this->user)
        ->patchJson("/api/v1/workspaces/{$this->workspace->public_id}", ['name' => 'Raka Dev', 'slug' => 'raka-dev'])
        ->assertOk()->assertJsonPath('data.slug', 'raka-dev');

    expect($this->workspace->fresh()->name)->toBe('Raka Dev');
});

it('rejects a taken workspace URL and hides other people\'s workspaces', function () {
    Workspace::forceCreate(['owner_id' => User::factory()->create()->id, 'type' => 'personal', 'name' => 'X', 'slug' => 'taken', 'public_id' => 'wsp_other']);

    $this->actingAs($this->user)->patchJson("/api/v1/workspaces/{$this->workspace->public_id}", ['slug' => 'taken'])
        ->assertUnprocessable()->assertJsonPath('errors.slug.0', 'That URL is taken. Try another one.');
    $this->actingAs($this->user)->getJson('/api/v1/workspaces/wsp_other')->assertNotFound();
});

it('updates the profile and re-verifies a changed email', function () {
    Mail::fake();

    $this->actingAs($this->user)->patchJson('/api/v1/settings/account', ['name' => 'Raka P', 'email' => 'NEW@venn.dev', 'current_password' => 'password'])
        ->assertOk()
        ->assertJsonPath('data.email', 'new@venn.dev')
        ->assertJsonPath('data.email_verified', false)
        ->assertJsonPath('meta.next', 'verify_email');

    Mail::assertSent(VerificationCodeMail::class, fn ($m) => $m->hasTo('new@venn.dev'));
});

it('keeps verification when only the name changes', function () {
    $this->actingAs($this->user)->patchJson('/api/v1/settings/account', ['name' => 'Raka P', 'email' => 'raka@venn.dev'])
        ->assertOk()->assertJsonPath('data.email_verified', true)->assertJsonMissingPath('meta.next');
});

it('stores notification switches', function () {
    $this->actingAs($this->user)->putJson('/api/v1/notification-settings', ['in_app' => true, 'email' => false])
        ->assertOk()->assertJsonPath('data.email', false);

    expect($this->user->notificationSetting->email)->toBeFalse();
});

it('deletes the account only with the right confirmation', function () {
    $this->actingAs($this->user)->deleteJson('/api/v1/settings/account', ['confirm' => 'wrong@venn.dev', 'current_password' => 'password'])
        ->assertUnprocessable()->assertJsonValidationErrors('confirm');

    $this->actingAs($this->user)->deleteJson('/api/v1/settings/account', ['confirm' => 'RAKA@venn.dev', 'current_password' => 'password'])
        ->assertNoContent();

    expect(User::find($this->user->id))->toBeNull()
        ->and(Workspace::find($this->workspace->id))->toBeNull();
    $this->assertGuest('web');
});

it('emails a project report to the team', function () {
    Mail::fake();

    $this->postJson('/api/v1/reports', ['url' => 'https://bad.vercel.app', 'reason' => 'phishing', 'details' => 'Asks for a bank password'])
        ->assertCreated()->assertJsonPath('data.status', 'received');

    Mail::assertSent(ProjectReportMail::class, fn ($m) => $m->report['url'] === 'https://bad.vercel.app');
});

it('validates and throttles reports', function () {
    Mail::fake();
    $this->postJson('/api/v1/reports', ['url' => 'nope', 'reason' => 'x'])
        ->assertUnprocessable()->assertJsonValidationErrors(['url', 'reason']);

    foreach (range(1, 4) as $i) {
        $this->postJson('/api/v1/reports', ['url' => 'https://a.vercel.app', 'reason' => 'spam']);
    }
    $this->postJson('/api/v1/reports', ['url' => 'https://a.vercel.app', 'reason' => 'spam'])->assertTooManyRequests();
});

it('renders the phase 4 pages', function (string $url, string $component, bool $auth) {
    ($auth ? $this->actingAs($this->user) : $this)->get($url)
        ->assertOk()->assertInertia(fn ($page) => $page->component($component));
})->with([
    ['/settings/workspace', 'console/settings-workspace', true],
    ['/settings/account', 'console/settings-account', true],
    ['/about', 'site/about', false],
    ['/brand', 'site/brand', false],
    ['/privacy', 'site/legal', false],
    ['/terms', 'site/legal', false],
    ['/report', 'site/report', false],
]);

it('sends guests from settings to sign in', function () {
    $this->get('/settings/account')->assertRedirect('/login');
});
