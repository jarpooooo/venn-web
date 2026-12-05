<?php

namespace Database\Factories;

use App\Models\Deployment;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Deployment>
 */
class DeploymentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'project_id' => Project::factory()->github(),
            'environment' => 'production',
            'branch' => 'main',
            'commit_sha' => fake()->regexify('[a-f0-9]{7}'),
            'status' => 'ready',
            'url' => 'https://'.fake()->slug(2).'.vercel.app',
            'started_at' => now(),
            'finished_at' => now(),
        ];
    }

    public function queued(): static
    {
        return $this->state(['status' => 'queued', 'url' => null, 'finished_at' => null]);
    }
}
