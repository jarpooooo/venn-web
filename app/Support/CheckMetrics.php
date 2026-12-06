<?php

namespace App\Support;

use App\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** Response time, uptime and error rate of a project, from its stored checks. */
class CheckMetrics
{
    /** range => [bucket count, minutes per bucket] */
    private const RANGES = ['24h' => [24, 60], '7d' => [28, 360], '30d' => [30, 1440]];

    /**
     * @return array{series: array<string, array{unit: string, points: list<array{t: string, v: float}>}>, summary: array{checks: int, uptime: ?float, error_rate: ?float, avg_response_ms: ?int}}
     */
    public static function for(Project $project, string $range): array
    {
        [$count, $minutes] = self::RANGES[$range];
        $end = CarbonImmutable::now()->startOfMinute();
        $start = $end->subMinutes($count * $minutes);

        $buckets = array_fill(0, $count, ['ok' => 0, 'total' => 0, 'ms' => 0, 'timed' => 0]);

        // Plain rows, not models: 1-minute checks are ~43k rows a month.
        $rows = DB::table('checks')->where('project_id', $project->id)
            ->where('checked_at', '>=', $start->toDateTimeString())->where('checked_at', '<=', $end->toDateTimeString())
            ->select(['checked_at', 'ok', 'response_ms'])->cursor();
        $startTs = $start->getTimestamp();

        foreach ($rows as $check) {
            $i = min($count - 1, max(0, intdiv(strtotime($check->checked_at.' UTC') - $startTs, 60 * $minutes)));
            $buckets[$i]['total']++;
            $buckets[$i]['ok'] += $check->ok ? 1 : 0;

            if ($check->ok && $check->response_ms !== null) {
                $buckets[$i]['ms'] += $check->response_ms;
                $buckets[$i]['timed']++;
            }
        }

        $series = ['response_time' => ['unit' => 'ms', 'points' => []], 'uptime' => ['unit' => 'percent', 'points' => []], 'error_rate' => ['unit' => 'percent', 'points' => []]];

        foreach ($buckets as $i => $b) {
            if ($b['total'] === 0) {
                continue;
            }

            $t = $start->addMinutes($i * $minutes)->toIso8601ZuluString();
            $uptime = round($b['ok'] / $b['total'] * 100, 2);

            if ($b['timed'] > 0) {
                $series['response_time']['points'][] = ['t' => $t, 'v' => round($b['ms'] / $b['timed'], 1)];
            }
            $series['uptime']['points'][] = ['t' => $t, 'v' => $uptime];
            $series['error_rate']['points'][] = ['t' => $t, 'v' => round(100 - $uptime, 2)];
        }

        $total = array_sum(array_column($buckets, 'total'));
        $ok = array_sum(array_column($buckets, 'ok'));
        $timed = array_sum(array_column($buckets, 'timed'));

        return [
            'series' => $series,
            'summary' => [
                'checks' => $total,
                'uptime' => $total ? round($ok / $total * 100, 2) : null,
                'error_rate' => $total ? round(100 - $ok / $total * 100, 2) : null,
                'avg_response_ms' => $timed ? (int) round(array_sum(array_column($buckets, 'ms')) / $timed) : null,
            ],
        ];
    }
}
