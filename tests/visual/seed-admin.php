<?php

/*
 * Admin QA data. Runs ONLY against the throwaway SQLite database that
 * tests/visual/admin.mjs points DB_DATABASE at (never venn_dev).
 * Prints a JSON line with the ids the screenshots need.
 */

use App\Models\Project;
use App\Models\Report;
use App\Models\User;
use App\Models\Workspace;
use Database\Seeders\DemoSeeder;

if (config('database.default') !== 'sqlite' || ! str_contains((string) config('database.connections.sqlite.database'), 'qa-screens')) {
    fwrite(STDERR, "Refusing to seed: not the QA sqlite database.\n");
    exit(1);
}

(new DemoSeeder)->run();
$admin = User::where('email', DemoSeeder::DEMO_EMAIL)->sole();
$admin->forceFill(['password' => 'password', 'is_admin' => true])->save();

$names = ['Nadia Putri', 'Raka Wijaya', 'Salsa Amelia', 'Dimas Pratama', 'Putri Maharani', 'Bagas Santoso', 'Aulia Rahman', 'Farhan Hidayat', 'Tono Hartanto', 'Sari Dewi', 'Budi Kusuma', 'Lina Marlina'];
$owner = null;

foreach ($names as $i => $name) {
    $user = User::forceCreate([
        'name' => $name, 'email' => strtolower(str_replace(' ', '.', $name)).'@example.com', 'password' => 'password',
        'email_verified_at' => $i % 4 === 3 ? null : now(), 'github_id' => $i % 2 === 0 ? 'gh'.$i : null,
        'github_username' => $i % 2 === 0 ? 'user'.$i : null,
    ]);
    $ws = Workspace::factory()->for($user, 'owner')->create(['type' => 'personal']);
    Project::factory()->github()->for($ws)->create(['name' => 'site-'.$i]);

    if ($name === 'Tono Hartanto') {
        $owner = Project::factory()->github()->for($ws)->create(['name' => 'bank-login-check']);
    }
}

$reasons = ['phishing', 'spam', 'malware', 'illegal', 'other'];
$statuses = ['received', 'received', 'in_review', 'dismissed', 'taken_down', 'received', 'other'];

foreach (range(0, 11) as $i) {
    Report::create([
        'project_id' => $i === 0 ? $owner->id : null,
        'url' => $i === 0 ? 'https://bank-login-check.vercel.app' : "https://scam-{$i}.vercel.app/login",
        'reason' => $i === 0 ? 'phishing' : $reasons[$i % 5],
        'details' => 'The page looks like a bank sign-in. It asks for a password and a one-time code, and the address is not the bank\'s.',
        'email' => $i % 3 === 0 ? null : "reporter{$i}@example.com",
        'status' => $i === 0 ? 'received' : (in_array($statuses[$i % 7], Report::STATUSES, true) ? $statuses[$i % 7] : 'received'),
    ]);
}

echo json_encode([
    'email' => $admin->email,
    'user' => User::where('email', 'tono.hartanto@example.com')->value('public_id'),
    'report' => Report::orderBy('id')->value('public_id'),
]);
