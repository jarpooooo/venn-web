<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Needs `php artisan schedule:work` locally (or one cron line in production).
Schedule::command('monitoring:run')->everyMinute()->withoutOverlapping();
Schedule::command('model:prune')->dailyAt('03:00');
Schedule::command('queue:watch-failed')->hourly();
Schedule::command('queue:prune-failed --hours=720')->daily();
