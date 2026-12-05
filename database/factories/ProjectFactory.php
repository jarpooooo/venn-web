<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Project>
 */
class ProjectFactory extends Factory
{
    /** Default: a URL monitor that has not been checked yet. */
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'source' => 'url',
            'name' => fake()->unique()->slug(2),
            'url' => 'https://'.fake()->domainName(),
            'interval_minutes' => 5,
            'status' => 'healthy',
            'environment' => 'production',
            'alert_failed_checks' => 3,
        ];
    }

    public function github(): static
    {
        return $this->state(fn (array $a) => [
            'source' => 'github',
            'url' => null,
            'repo_full_name' => 'venn-demo/'.$a['name'],
            'branch' => 'main',
        ]);
    }
}
