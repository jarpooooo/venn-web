<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * MOCK: only data that has no real source yet.
 * - GitHub (OAuth not built): user placeholder, repos, branches.
 * - Metrics (Vercel log drain not built): sample series.
 * Projects, deployments, checks, incidents and usage are real (database).
 */
class Mock
{
    private static function now(): CarbonImmutable
    {
        return CarbonImmutable::now('UTC');
    }

    private static function ago(int $minutes): string
    {
        return self::now()->subMinutes($minutes)->toIso8601ZuluString();
    }

    /** GitHub callback placeholder. TODO(real): Socialite user. */
    public static function user(array $overrides = []): array
    {
        return array_merge([
            'id' => 'usr_github_placeholder',
            'name' => 'GitHub user',
            'email' => null,
            'avatar_url' => null,
            'verified' => false,
            'email_verified_at' => null,
            'created_at' => self::now()->toIso8601ZuluString(),
        ], $overrides);
    }

    /**
     * Sample public repos (W11f). `supported` = JS/static, the only stacks Venn deploys.
     * TODO(real): GitHub API.
     *
     * @return list<array<string, mixed>>
     */
    public static function repos(): array
    {
        $rows = [
            ['kas-warung', 'Ruby', 60 * 48, false],
            ['portfolio-2026', 'Next.js', 60 * 24 * 5, true],
            ['laporan-pkl', 'Static HTML', 60 * 24 * 21, true],
            ['catatan-harian', 'Node.js', 5, true],
            ['invoice-desk', 'React', 14, true],
            ['recipe-box', 'Astro', 120, true],
            ['meetup-planner', 'Node.js', 60 * 24, true],
        ];

        return array_map(fn (array $r) => [
            'name' => $r[0],
            'owner' => 'venn-demo',
            'full_name' => "venn-demo/{$r[0]}",
            'language' => $r[1],
            'default_branch' => 'main',
            'updated_at' => self::ago($r[2]),
            'supported' => $r[3],
            'imported' => false,
        ], $rows);
    }

    /** @return list<array<string, mixed>> */
    public static function branches(string $owner, string $repo): array
    {
        return [
            ['name' => 'main', 'default' => true, 'last_commit' => ['sha' => '8f3c2a1', 'message' => 'Fix navbar on small screens', 'committed_at' => self::ago(60 * 3)]],
            ['name' => 'dev', 'default' => false, 'last_commit' => ['sha' => 'b71e9d0', 'message' => 'Add pricing section', 'committed_at' => self::ago(60 * 5)]],
        ];
    }

    /**
     * Sample metric series (W14b). TODO(real): Vercel metrics.
     *
     * @return array<string, array{unit: string, points: list<array{t: string, v: float}>}>
     */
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

    /** @return array{unit: string, points: list<array{t: string, v: float}>} */
    private static function series(string $unit, int $points, int $stepMinutes, float $base, float $spread): array
    {
        $values = [];
        for ($i = $points - 1; $i >= 0; $i--) {
            $values[] = ['t' => self::ago($i * $stepMinutes), 'v' => round($base + sin($i * 0.9) * $spread, 2)];
        }

        return ['unit' => $unit, 'points' => $values];
    }
}
