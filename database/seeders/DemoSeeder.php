<?php

namespace Database\Seeders;

use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Demo data for a presentation: one demo user, 3 projects, deployments and
 * one open incident. Run by hand only:
 *
 *   php artisan db:seed --class=DemoSeeder
 *
 * Refuses to run in production. Only touches the demo user (DEMO_EMAIL):
 * running it again deletes that user and seeds them fresh.
 */
class DemoSeeder extends Seeder
{
    public const DEMO_EMAIL = 'demo@venn.test';

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('DemoSeeder does not run in production.');

            return;
        }

        $password = Str::password(12, symbols: false);

        DB::transaction(function () use ($password) {
            User::where('email', self::DEMO_EMAIL)->get()->each(function (User $old) {
                Workspace::where('owner_id', $old->id)->get()->each->delete();
                $old->delete();
            });

            $user = User::forceCreate([
                'name' => 'Demo Venn',
                'email' => self::DEMO_EMAIL,
                'password' => $password,
                'email_verified_at' => now(),
            ]);
            $workspace = Workspace::create([
                'owner_id' => $user->id, 'type' => 'personal', 'name' => 'Demo Venn', 'slug' => 'demo-venn',
            ]);
            $user->notificationSetting()->create(['in_app' => true, 'email' => true]);

            $this->campusSite($workspace);
            $this->invoiceDesk($workspace, $user);
            $this->portfolio($workspace, $user);
        });

        $this->command?->info('Demo user ready.');
        $this->command?->line('  Email:    '.self::DEMO_EMAIL);
        $this->command?->line('  Password: '.$password);
    }

    /** URL monitor that is down right now, with an open incident. */
    private function campusSite(Workspace $workspace): void
    {
        $site = Project::create([
            'workspace_id' => $workspace->id, 'source' => 'url', 'name' => 'Kampus website',
            'url' => 'https://kampus.example.ac.id', 'interval_minutes' => 5, 'status' => 'down',
            'environment' => 'production', 'alert_failed_checks' => 3, 'last_check_at' => now(),
        ]);

        foreach (range(0, 40) as $i) {
            $ok = $i > 2;
            $site->checks()->create([
                'ok' => $ok, 'status_code' => $ok ? 200 : 502,
                'response_ms' => $ok ? 180 + ($i * 37) % 300 : null,
                'error' => $ok ? null : 'HTTP 502', 'checked_at' => now()->subHours($i * 7),
            ]);
        }

        $site->incidents()->create([
            'title' => 'Kampus website is down', 'status' => 'open', 'started_at' => now()->subMinutes(20),
        ]);
    }

    /** GitHub project with a history of deploys and one queued. */
    private function invoiceDesk(Workspace $workspace, User $user): void
    {
        $app = Project::create([
            'workspace_id' => $workspace->id, 'source' => 'github', 'name' => 'invoice-desk',
            'repo_full_name' => 'venn-demo/invoice-desk', 'branch' => 'main', 'interval_minutes' => 10,
            'status' => 'healthy', 'environment' => 'production', 'alert_failed_checks' => 3,
            'last_check_at' => now()->subMinutes(3),
        ]);

        foreach ([['a41c2d0', 'failed', 5], ['3d9be11', 'ready', 3], ['9f21e0c', 'ready', 2]] as [$sha, $status, $days]) {
            $deployment = Deployment::create([
                'project_id' => $app->id, 'environment' => 'production', 'branch' => 'main',
                'commit_sha' => $sha, 'status' => $status,
                'url' => $status === 'ready' ? 'https://invoice-desk.vercel.app' : null,
                'triggered_by' => $user->id, 'started_at' => now()->subDays($days),
                'finished_at' => now()->subDays($days)->addMinutes(2),
            ]);
            $deployment->logs()->create(['level' => 'info', 'message' => 'Running "npm run build"', 'logged_at' => now()->subDays($days)]);

            if ($status === 'failed') {
                $deployment->logs()->create(['level' => 'error', 'message' => 'Build failed: Cannot find module "./config"', 'logged_at' => now()->subDays($days)]);
            }
        }

        Deployment::create([
            'project_id' => $app->id, 'environment' => 'production', 'branch' => 'main',
            'commit_sha' => '3bc7875', 'status' => 'queued', 'triggered_by' => $user->id, 'started_at' => now(),
        ]);

        foreach (range(0, 30) as $i) {
            $app->checks()->create([
                'ok' => true, 'status_code' => 200, 'response_ms' => 120 + ($i * 13) % 90,
                'checked_at' => now()->subHours($i * 8),
            ]);
        }
    }

    /** Small static site on staging. */
    private function portfolio(Workspace $workspace, User $user): void
    {
        $site = Project::create([
            'workspace_id' => $workspace->id, 'source' => 'github', 'name' => 'portfolio-2026',
            'repo_full_name' => 'venn-demo/portfolio-2026', 'branch' => 'main', 'interval_minutes' => 30,
            'status' => 'healthy', 'environment' => 'staging', 'alert_failed_checks' => 3,
            'last_check_at' => now()->subMinutes(12),
        ]);

        Deployment::create([
            'project_id' => $site->id, 'environment' => 'staging', 'branch' => 'main',
            'commit_sha' => 'e07a5c2', 'status' => 'ready', 'url' => 'https://portfolio-2026.vercel.app',
            'triggered_by' => $user->id, 'started_at' => now()->subDay(), 'finished_at' => now()->subDay()->addMinute(),
        ]);
    }
}
