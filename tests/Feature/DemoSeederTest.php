<?php

use App\Models\Incident;
use App\Models\Project;
use App\Models\User;
use Database\Seeders\DemoSeeder;

it('seeds one demo user with 3 projects and an open incident', function () {
    $other = User::factory()->create();

    $this->seed(DemoSeeder::class);
    $this->seed(DemoSeeder::class); // running twice replaces only the demo data

    $demo = User::where('email', DemoSeeder::DEMO_EMAIL)->sole();
    expect(Project::whereHas('workspace', fn ($q) => $q->where('owner_id', $demo->id))->count())->toBe(3)
        ->and(Incident::where('status', 'open')->count())->toBe(1)
        ->and($demo->hasVerifiedEmail())->toBeTrue()
        ->and($other->fresh())->not->toBeNull();
});

it('does nothing in production', function () {
    app()->detectEnvironment(fn () => 'production');

    (new DemoSeeder)->run();

    expect(User::where('email', DemoSeeder::DEMO_EMAIL)->exists())->toBeFalse();
});
