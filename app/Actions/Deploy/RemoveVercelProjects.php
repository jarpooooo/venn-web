<?php

namespace App\Actions\Deploy;

use App\Models\Project;
use App\Services\Vercel;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Remove the Vercel projects Venn created for the given projects, so their
 * addresses stop working. Best effort: a Vercel failure never blocks a delete.
 */
class RemoveVercelProjects
{
    public function __construct(private Vercel $vercel) {}

    /** @param iterable<Project> $projects */
    public function __invoke(iterable $projects): void
    {
        if (! $this->vercel->configured()) {
            return;
        }

        foreach ($projects as $project) {
            if (! $project->vercel_project_id) {
                continue;
            }

            try {
                $this->vercel->deleteProject($project->vercel_project_id);
            } catch (Throwable $e) {
                Log::warning('Could not remove the Vercel project', ['project' => $project->public_id, 'error' => $e->getMessage()]);
            }
        }
    }
}
