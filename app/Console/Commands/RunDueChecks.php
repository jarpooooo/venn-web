<?php

namespace App\Console\Commands;

use App\Actions\Monitoring\RunCheck;
use App\Models\Project;
use Illuminate\Console\Command;
use Throwable;

class RunDueChecks extends Command
{
    protected $signature = 'monitoring:run';

    protected $description = 'Run uptime checks for every project whose interval has passed';

    public function handle(RunCheck $runCheck): int
    {
        $ran = 0;

        Project::query()
            ->with('workspace.owner')
            ->whereNull('monitoring_paused_at')
            ->orderBy('id')
            ->each(function (Project $project) use ($runCheck, &$ran) {
                $due = $project->last_check_at === null
                    || $project->last_check_at->lte(now()->subMinutes($project->interval_minutes));

                if (! $due) {
                    return;
                }

                // One broken project must not stop the rest.
                try {
                    $ran += $runCheck($project) ? 1 : 0;
                } catch (Throwable $e) {
                    report($e);
                }
            });

        $this->info("Ran {$ran} checks.");

        return self::SUCCESS;
    }
}
