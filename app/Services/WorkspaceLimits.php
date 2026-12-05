<?php

namespace App\Services;

use App\Exceptions\LimitReached;
use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Limits of the shared Vercel account, per workspace. Every write that can
 * break a limit goes through here: the check and the insert run in one
 * transaction with the workspace row locked, so two requests can't both
 * squeeze in the last slot.
 */
class WorkspaceLimits
{
    public const PROJECTS = 5;

    public const DEPLOYS_PER_DAY = 10;

    public const FAST_CHECK_PROJECTS = 1;

    /**
     * Numbers for the sidebar usage block.
     *
     * @return array{projects: array{used: int, limit: int}, deploys: array{used: int, limit: int, resets_at: string}, fast_checks: array{used: int, limit: int}}
     */
    public function usage(Workspace $workspace): array
    {
        return [
            'projects' => ['used' => $this->projectCount($workspace), 'limit' => self::PROJECTS],
            'deploys' => [
                'used' => $this->deploysToday($workspace),
                'limit' => self::DEPLOYS_PER_DAY,
                'resets_at' => Carbon::now('UTC')->addDay()->startOfDay()->toIso8601ZuluString(),
            ],
            'fast_checks' => ['used' => $this->fastCheckCount($workspace), 'limit' => self::FAST_CHECK_PROJECTS],
        ];
    }

    /** @param array<string, mixed> $attributes */
    public function createProject(Workspace $workspace, array $attributes): Project
    {
        return DB::transaction(function () use ($workspace, $attributes) {
            $this->lock($workspace);

            if ($this->projectCount($workspace) >= self::PROJECTS) {
                throw LimitReached::projects(self::PROJECTS);
            }

            $this->assertFastCheckAllowed($workspace, (int) ($attributes['interval_minutes'] ?? 5));

            return $workspace->projects()->create($attributes);
        });
    }

    /** Change a project's check interval without breaking the 1-minute limit. */
    public function changeInterval(Project $project, int $minutes): void
    {
        DB::transaction(function () use ($project, $minutes) {
            $this->lock($project->workspace);
            $this->assertFastCheckAllowed($project->workspace, $minutes, $project);
            $project->update(['interval_minutes' => $minutes]);
        });
    }

    /** @param array<string, mixed> $attributes */
    public function queueDeployment(Project $project, User $user, array $attributes): Deployment
    {
        return DB::transaction(function () use ($project, $user, $attributes) {
            $this->lock($project->workspace);

            if ($this->deploysToday($project->workspace) >= self::DEPLOYS_PER_DAY) {
                throw LimitReached::deploys(self::DEPLOYS_PER_DAY);
            }

            return $project->deployments()->create([
                ...$attributes,
                'status' => 'queued',
                'triggered_by' => $user->id,
                'started_at' => now(),
            ]);
        });
    }

    private function assertFastCheckAllowed(Workspace $workspace, int $minutes, ?Project $except = null): void
    {
        if ($minutes !== 1) {
            return;
        }

        $others = $workspace->projects()
            ->where('interval_minutes', 1)
            ->when($except, fn ($q) => $q->whereKeyNot($except->getKey()))
            ->count();

        if ($others >= self::FAST_CHECK_PROJECTS) {
            throw LimitReached::fastChecks(self::FAST_CHECK_PROJECTS);
        }
    }

    private function lock(Workspace $workspace): void
    {
        Workspace::whereKey($workspace->getKey())->lockForUpdate()->first();
    }

    private function projectCount(Workspace $workspace): int
    {
        return $workspace->projects()->count();
    }

    private function fastCheckCount(Workspace $workspace): int
    {
        return $workspace->projects()->where('interval_minutes', 1)->count();
    }

    /** Deploys since 00:00 UTC today, across the workspace's projects (deleted ones too). */
    private function deploysToday(Workspace $workspace): int
    {
        return Deployment::query()
            ->whereIn('project_id', Project::withTrashed()->where('workspace_id', $workspace->getKey())->select('id'))
            ->where('created_at', '>=', Carbon::now('UTC')->startOfDay())
            ->count();
    }
}
