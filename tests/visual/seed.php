<?php

/*
 * QA data for tests/visual/qa.mjs. Runs ONLY against the throwaway SQLite
 * database the script points DB_DATABASE at (never venn_dev).
 * Prints a JSON line with the ids the screenshots need.
 */

use App\Models\Incident;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Database\Seeders\DemoSeeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;

if (config('database.default') !== 'sqlite' || ! str_contains((string) config('database.connections.sqlite.database'), 'qa-screens')) {
    fwrite(STDERR, "Refusing to seed: not the QA sqlite database.\n");
    exit(1);
}

(new DemoSeeder)->run();
$full = User::where('email', DemoSeeder::DEMO_EMAIL)->sole();
$full->forceFill(['password' => 'password'])->save();

$make = function (string $email, bool $verified, int $projects) {
    $user = User::forceCreate([
        'name' => 'QA '.strtok($email, '@'), 'email' => $email, 'password' => 'password',
        'email_verified_at' => $verified ? now() : null,
    ]);
    $ws = Workspace::create(['owner_id' => $user->id, 'type' => 'personal', 'name' => $user->name, 'slug' => strtok($email, '@')]);
    $user->notificationSetting()->create(['in_app' => true, 'email' => true]);

    for ($i = 1; $i <= $projects; $i++) {
        Project::create([
            'workspace_id' => $ws->id, 'source' => 'url', 'name' => "Site {$i}", 'url' => "https://site{$i}.example.com",
            'interval_minutes' => 5, 'status' => 'healthy', 'environment' => 'production', 'alert_failed_checks' => 3,
            'last_check_at' => now()->subMinutes($i),
        ]);
    }

    return $user;
};

$make('empty@qa.test', true, 0);
$make('limit@qa.test', true, 5);
$unverified = $make('unverified@qa.test', false, 1);
$unverified->forceFill(['verification_code_hash' => Hash::make('123456'), 'verification_expires_at' => now()->subMinute()])->save();

$project = Project::whereHas('workspace', fn ($q) => $q->where('owner_id', $full->id))->where('source', 'github')->where('name', 'invoice-desk')->sole();

echo json_encode([
    'project' => $project->public_id,
    'incident' => Incident::sole()->public_id,
    'reset' => Password::createToken($full),
    'email' => $full->email,
]).PHP_EOL;
