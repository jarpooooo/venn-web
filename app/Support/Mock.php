<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * Fake payloads for the v1 API. Shaped like the Figma screens (W06..W18).
 * TODO(real): replace every method with Eloquent queries / Vercel + GitHub calls.
 */
class Mock
{
    public const VERIFY_CODE = '123456';

    public const LOGIN_PASSWORD = 'password';

    private static function now(): CarbonImmutable
    {
        return CarbonImmutable::parse('2026-11-20T09:30:00Z');
    }

    private static function ago(int $minutes): string
    {
        return self::now()->subMinutes($minutes)->toIso8601ZuluString();
    }

    // ---- Users / workspaces ----

    public static function user(array $overrides = []): array
    {
        return array_merge([
            'id' => 'usr_k7d2m9',
            'name' => 'Raka Pratama',
            'email' => 'raka@venn.dev',
            'avatar_url' => null,
            'verified' => true,
            'email_verified_at' => self::ago(60 * 24 * 12),
            'created_at' => self::ago(60 * 24 * 14),
        ], $overrides);
    }

    public static function workspaces(): array
    {
        return [
            [
                'id' => 'wsp_p3n8x1',
                'type' => 'personal',
                'name' => 'Raka Pratama',
                'owner_id' => 'usr_k7d2m9',
                'projects_count' => 4,
                'created_at' => self::ago(60 * 24 * 14),
            ],
            [
                'id' => 'wsp_t5q2c8',
                'type' => 'team',
                'name' => 'Kelompok 3 Web',
                'owner_id' => 'usr_k7d2m9',
                'projects_count' => 2,
                'created_at' => self::ago(60 * 24 * 6),
            ],
        ];
    }

    public static function workspace(string $id): ?array
    {
        return collect(self::workspaces())->firstWhere('id', $id);
    }

    public static function newWorkspace(array $input): array
    {
        return [
            'id' => 'wsp_n9v4b2',
            'type' => $input['type'],
            'name' => $input['name'],
            'owner_id' => 'usr_k7d2m9',
            'projects_count' => 0,
            'created_at' => self::now()->toIso8601ZuluString(),
        ];
    }

    // ---- Projects ----

    public static function projects(): array
    {
        return [
            [
                'id' => 'prj_a1b2c3',
                'name' => 'venn-landing',
                'source' => 'github',
                'repo' => 'rakapratama/venn-landing',
                'branch' => 'main',
                'environment' => 'production',
                'status' => 'healthy',
                'url' => 'https://venn-landing.vercel.app',
                'interval_minutes' => 5,
                'last_check_at' => self::ago(2),
                'uptime_30d' => 99.98,
                'response_time_ms' => 182,
                'created_at' => self::ago(60 * 24 * 13),
            ],
            [
                'id' => 'prj_d4e5f6',
                'name' => 'kasir-app',
                'source' => 'github',
                'repo' => 'rakapratama/kasir-app',
                'branch' => 'main',
                'environment' => 'production',
                'status' => 'down',
                'url' => 'https://kasir-app.vercel.app',
                'interval_minutes' => 1,
                'last_check_at' => self::ago(1),
                'uptime_30d' => 97.41,
                'response_time_ms' => null,
                'created_at' => self::ago(60 * 24 * 10),
            ],
            [
                'id' => 'prj_g7h8i9',
                'name' => 'portfolio',
                'source' => 'github',
                'repo' => 'rakapratama/portfolio',
                'branch' => 'dev',
                'environment' => 'staging',
                'status' => 'building',
                'url' => 'https://portfolio-raka.vercel.app',
                'interval_minutes' => 10,
                'last_check_at' => self::ago(8),
                'uptime_30d' => 99.72,
                'response_time_ms' => 240,
                'created_at' => self::ago(60 * 24 * 8),
            ],
            [
                'id' => 'prj_j1k2l3',
                'name' => 'campus-api',
                'source' => 'url',
                'repo' => null,
                'branch' => null,
                'environment' => 'production',
                'status' => 'degraded',
                'url' => 'https://api.kampus.ac.id/health',
                'interval_minutes' => 5,
                'last_check_at' => self::ago(4),
                'uptime_30d' => 98.9,
                'response_time_ms' => 1840,
                'created_at' => self::ago(60 * 24 * 5),
            ],
        ];
    }

    public static function project(string $id): ?array
    {
        $project = collect(self::projects())->firstWhere('id', $id);

        return $project ? array_merge($project, ['alert_rule' => self::alertRules()]) : null;
    }

    public static function newProject(array $input): array
    {
        $slug = str($input['name'])->slug()->toString();
        $isUrl = $input['source'] === 'url';

        return [
            'id' => 'prj_m4n5o6',
            'name' => $input['name'],
            'source' => $input['source'],
            'repo' => $isUrl ? null : $input['repo'],
            'branch' => $isUrl ? null : $input['branch'],
            'environment' => $input['environment'] ?? 'production',
            'status' => $isUrl ? 'healthy' : 'building',
            'url' => $isUrl ? $input['url'] : "https://{$slug}.vercel.app",
            'interval_minutes' => $input['interval_minutes'] ?? 5,
            'last_check_at' => null,
            'uptime_30d' => null,
            'response_time_ms' => null,
            'alert_rule' => ['failed_checks_threshold' => 3, 'interval_minutes' => $input['interval_minutes'] ?? 5],
            'created_at' => self::now()->toIso8601ZuluString(),
        ];
    }

    public static function overview(string $id): array
    {
        $project = self::project($id);

        return [
            'project' => $project,
            'status' => $project['status'],
            'latest_deployment' => self::deploymentsFor($id)[0] ?? null,
            'uptime' => ['24h' => 100.0, '7d' => 99.86, '30d' => $project['uptime_30d']],
            'response_time' => self::series('response_time_ms', 24, 60, 180, 60),
            'recent_incidents' => array_values(array_filter(
                self::incidents(),
                fn ($i) => $i['project']['id'] === $id,
            )),
        ];
    }

    // ---- GitHub ----

    public static function repos(): array
    {
        return [
            ['name' => 'venn-landing', 'owner' => 'rakapratama', 'full_name' => 'rakapratama/venn-landing', 'language' => 'TypeScript', 'default_branch' => 'main', 'updated_at' => self::ago(60 * 3), 'imported' => true],
            ['name' => 'kasir-app', 'owner' => 'rakapratama', 'full_name' => 'rakapratama/kasir-app', 'language' => 'JavaScript', 'default_branch' => 'main', 'updated_at' => self::ago(60 * 26), 'imported' => true],
            ['name' => 'portfolio', 'owner' => 'rakapratama', 'full_name' => 'rakapratama/portfolio', 'language' => 'TypeScript', 'default_branch' => 'main', 'updated_at' => self::ago(60 * 50), 'imported' => true],
            ['name' => 'tugas-pbw', 'owner' => 'rakapratama', 'full_name' => 'rakapratama/tugas-pbw', 'language' => 'HTML', 'default_branch' => 'main', 'updated_at' => self::ago(60 * 24 * 4), 'imported' => false],
            ['name' => 'weather-widget', 'owner' => 'rakapratama', 'full_name' => 'rakapratama/weather-widget', 'language' => 'JavaScript', 'default_branch' => 'master', 'updated_at' => self::ago(60 * 24 * 9), 'imported' => false],
        ];
    }

    public static function branches(string $owner, string $repo): array
    {
        return [
            ['name' => 'main', 'default' => true, 'last_commit' => ['sha' => '8f3c2a1', 'message' => 'Fix navbar on mobile', 'committed_at' => self::ago(60 * 3)]],
            ['name' => 'dev', 'default' => false, 'last_commit' => ['sha' => 'b71e9d0', 'message' => 'Add pricing section', 'committed_at' => self::ago(60 * 5)]],
            ['name' => 'feat/dark-mode', 'default' => false, 'last_commit' => ['sha' => '4ac0f3e', 'message' => 'Dark mode tokens', 'committed_at' => self::ago(60 * 30)]],
        ];
    }

    // ---- Deployments ----

    public static function deployments(): array
    {
        $rows = [
            ['dpl_q1w2e3', 'prj_d4e5f6', 'kasir-app', 'production', 'main', 'c92b11f', 'Update payment form', 'error', 42, 38],
            ['dpl_r4t5y6', 'prj_g7h8i9', 'portfolio', 'staging', 'dev', 'b71e9d0', 'Add pricing section', 'building', 6, null],
            ['dpl_u7i8o9', 'prj_a1b2c3', 'venn-landing', 'production', 'main', '8f3c2a1', 'Fix navbar on mobile', 'ready', 180, 41],
            ['dpl_p0a1s2', 'prj_d4e5f6', 'kasir-app', 'production', 'main', 'a01d77e', 'Add receipt print', 'ready', 60 * 26, 35],
            ['dpl_d3f4g5', 'prj_a1b2c3', 'venn-landing', 'production', 'main', '1e5f0b2', 'Hero copy', 'ready', 60 * 48, 39],
        ];

        return array_map(fn ($r) => [
            'id' => $r[0],
            'project' => ['id' => $r[1], 'name' => $r[2]],
            'environment' => $r[3],
            'branch' => $r[4],
            'commit' => ['sha' => $r[5], 'message' => $r[6], 'author' => 'rakapratama'],
            'status' => $r[7],
            'url' => "https://{$r[2]}-{$r[5]}.vercel.app",
            'duration_seconds' => $r[9],
            'created_at' => self::ago($r[8]),
            'ready_at' => $r[9] ? self::now()->subMinutes($r[8])->addSeconds($r[9])->toIso8601ZuluString() : null,
        ], $rows);
    }

    public static function deploymentsFor(string $projectId): array
    {
        return array_values(array_filter(self::deployments(), fn ($d) => $d['project']['id'] === $projectId));
    }

    public static function deployment(string $id): ?array
    {
        return collect(self::deployments())->firstWhere('id', $id);
    }

    public static function queuedDeployment(array $project, array $input): array
    {
        return [
            'id' => 'dpl_z9x8c7',
            'project' => ['id' => $project['id'], 'name' => $project['name']],
            'environment' => $input['environment'],
            'branch' => $input['branch'] ?? $project['branch'],
            'commit' => null,
            'status' => 'queued',
            'url' => null,
            'duration_seconds' => null,
            'created_at' => self::now()->toIso8601ZuluString(),
            'ready_at' => null,
        ];
    }

    public static function rollback(array $deployment): array
    {
        return [
            'id' => 'rbk_h6j7k8',
            'deployment_id' => $deployment['id'],
            'project' => $deployment['project'],
            'status' => 'queued',
            'target' => self::deployment('dpl_p0a1s2'),
            'created_at' => self::now()->toIso8601ZuluString(),
        ];
    }

    public static function logs(string $deploymentId, ?string $level = null): array
    {
        $lines = [
            [0, 'info', 'Cloning github.com/rakapratama/kasir-app (branch: main, commit: c92b11f)'],
            [2, 'info', 'Running "npm install"'],
            [14, 'warn', 'npm WARN deprecated inflight@1.0.6'],
            [21, 'info', 'Running "npm run build"'],
            [30, 'info', 'vite v6.0.3 building for production...'],
            [36, 'error', 'src/pages/Payment.tsx(42,7): Property "total" does not exist on type "Order".'],
            [38, 'error', 'Build failed with exit code 1'],
        ];
        $start = CarbonImmutable::parse(self::deployment($deploymentId)['created_at'] ?? self::now());

        $logs = array_map(fn ($l, $i) => [
            'id' => 'log_'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT),
            'timestamp' => $start->addSeconds($l[0])->toIso8601ZuluString(),
            'level' => $l[1],
            'message' => $l[2],
        ], $lines, array_keys($lines));

        return $level ? array_values(array_filter($logs, fn ($l) => $l['level'] === $level)) : $logs;
    }

    // ---- Monitoring ----

    public static function checks(string $projectId, string $range): array
    {
        $count = ['24h' => 24, '7d' => 28, '30d' => 30][$range];
        $step = ['24h' => 60, '7d' => 360, '30d' => 1440][$range];

        return array_map(function ($i) use ($step, $count) {
            $failed = $i < 3;

            return [
                'id' => 'chk_'.str_pad((string) ($count - $i), 4, '0', STR_PAD_LEFT),
                'checked_at' => self::ago($i * $step),
                'ok' => ! $failed,
                'status_code' => $failed ? 502 : 200,
                'response_time_ms' => $failed ? null : 150 + ($i * 37) % 120,
                'region' => 'sin1',
                'error' => $failed ? 'Bad Gateway' : null,
            ];
        }, range(0, $count - 1));
    }

    public static function freshCheck(): array
    {
        return [
            'id' => 'chk_9001',
            'checked_at' => self::now()->toIso8601ZuluString(),
            'ok' => true,
            'status_code' => 200,
            'response_time_ms' => 176,
            'region' => 'sin1',
            'error' => null,
        ];
    }

    public static function metrics(string $range): array
    {
        $points = ['24h' => 24, '7d' => 28, '30d' => 30][$range];
        $step = ['24h' => 60, '7d' => 360, '30d' => 1440][$range];

        return [
            'response_time' => self::series('ms', $points, $step, 180, 70),
            'uptime' => self::series('percent', $points, $step, 99.5, 0.5),
            'error_rate' => self::series('percent', $points, $step, 0.4, 0.4),
        ];
    }

    private static function series(string $unit, int $points, int $stepMinutes, float $base, float $spread): array
    {
        $values = [];
        for ($i = $points - 1; $i >= 0; $i--) {
            $wave = sin($i * 0.9) * $spread;
            $values[] = ['t' => self::ago($i * $stepMinutes), 'v' => round($base + $wave, 2)];
        }

        return ['unit' => $unit, 'points' => $values];
    }

    public static function runtimes(): array
    {
        return [
            ['project' => ['id' => 'prj_a1b2c3', 'name' => 'venn-landing'], 'runtime' => 'node', 'version' => '22.x', 'framework' => 'vite'],
            ['project' => ['id' => 'prj_d4e5f6', 'name' => 'kasir-app'], 'runtime' => 'node', 'version' => '20.x', 'framework' => 'react'],
            ['project' => ['id' => 'prj_g7h8i9', 'name' => 'portfolio'], 'runtime' => 'static', 'version' => null, 'framework' => 'astro'],
            ['project' => ['id' => 'prj_j1k2l3', 'name' => 'campus-api'], 'runtime' => null, 'version' => null, 'framework' => null],
        ];
    }

    // ---- Incidents / alerts ----

    public static function incidents(): array
    {
        return [
            [
                'id' => 'inc_x1y2z3',
                'title' => 'kasir-app is down',
                'status' => 'open',
                'severity' => 'critical',
                'project' => ['id' => 'prj_d4e5f6', 'name' => 'kasir-app'],
                'cause' => '502 Bad Gateway on 3 checks in a row',
                'started_at' => self::ago(38),
                'acknowledged_at' => null,
                'resolved_at' => null,
            ],
            [
                'id' => 'inc_v4b5n6',
                'title' => 'campus-api is slow',
                'status' => 'open',
                'severity' => 'warning',
                'project' => ['id' => 'prj_j1k2l3', 'name' => 'campus-api'],
                'cause' => 'Response time over 1500 ms',
                'started_at' => self::ago(95),
                'acknowledged_at' => self::ago(80),
                'resolved_at' => null,
            ],
            [
                'id' => 'inc_m7k8j9',
                'title' => 'venn-landing is down',
                'status' => 'resolved',
                'severity' => 'critical',
                'project' => ['id' => 'prj_a1b2c3', 'name' => 'venn-landing'],
                'cause' => 'DNS timeout',
                'started_at' => self::ago(60 * 24 * 3),
                'acknowledged_at' => self::ago(60 * 24 * 3 - 4),
                'resolved_at' => self::ago(60 * 24 * 3 - 17),
            ],
        ];
    }

    public static function incident(string $id): ?array
    {
        $incident = collect(self::incidents())->firstWhere('id', $id);
        if (! $incident) {
            return null;
        }

        return array_merge($incident, [
            'affected_project' => self::project($incident['project']['id']),
            'failed_checks' => array_slice(self::checks($incident['project']['id'], '24h'), 0, 3),
            'linked_deployment' => self::deploymentsFor($incident['project']['id'])[0] ?? null,
            'timeline' => [
                ['at' => self::ago(42), 'type' => 'deployment', 'message' => 'Deployment dpl_q1w2e3 went live'],
                ['at' => self::ago(40), 'type' => 'check_failed', 'message' => 'Check failed: 502 Bad Gateway'],
                ['at' => self::ago(39), 'type' => 'check_failed', 'message' => 'Check failed: 502 Bad Gateway'],
                ['at' => self::ago(38), 'type' => 'check_failed', 'message' => 'Check failed: 502 Bad Gateway'],
                ['at' => self::ago(38), 'type' => 'opened', 'message' => 'Incident opened after 3 failed checks'],
                ['at' => self::ago(38), 'type' => 'notified', 'message' => 'Alert sent: in-app, email'],
            ],
        ]);
    }

    public static function alertRules(): array
    {
        return ['failed_checks_threshold' => 3, 'interval_minutes' => 5];
    }

    public static function notificationSettings(): array
    {
        return ['in_app' => true, 'email' => true];
    }

    public static function account(): array
    {
        return [
            'id' => 'usr_k7d2m9',
            'name' => 'Raka Pratama',
            'email' => 'raka@venn.dev',
            'github' => ['connected' => true, 'username' => 'rakapratama'],
            'created_at' => self::ago(60 * 24 * 14),
        ];
    }
}
