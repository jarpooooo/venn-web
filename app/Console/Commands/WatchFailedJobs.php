<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/** Logs an error when queue jobs failed lately, so a log alert (or Sentry) can pick it up. */
class WatchFailedJobs extends Command
{
    protected $signature = 'queue:watch-failed {--hours=1 : How far back to look}';

    protected $description = 'Log an error when queue jobs failed in the last hours';

    public function handle(): int
    {
        $count = DB::table(config('queue.failed.table', 'failed_jobs'))
            ->where('failed_at', '>=', now()->subHours((int) $this->option('hours')))
            ->count();

        if ($count > 0) {
            Log::error("{$count} queue job(s) failed in the last {$this->option('hours')}h. Run `php artisan queue:failed`.");
            $this->error("{$count} failed job(s).");

            return self::FAILURE;
        }

        $this->info('No failed jobs.');

        return self::SUCCESS;
    }
}
