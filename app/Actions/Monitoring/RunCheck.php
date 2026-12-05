<?php

namespace App\Actions\Monitoring;

use App\Models\Check;
use App\Models\Project;
use App\Rules\PublicUrl;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Throwable;

/**
 * One uptime check: GET the project address (no redirects, 10 s), store the
 * result and update the project's status. Up = any answer below 400.
 */
class RunCheck
{
    public const SLOW_MS = 1500;

    /** Returns null when the project has no address yet (GitHub import never deployed). */
    public function __invoke(Project $project): ?Check
    {
        $url = $project->source === 'url'
            ? $project->url
            : $project->deployments()->where('status', 'ready')->latest('id')->value('url');

        if (! $url) {
            return null;
        }

        [$ok, $code, $ms, $error] = $this->probe($url);

        $check = $project->checks()->create([
            'ok' => $ok,
            'status_code' => $code,
            'response_ms' => $ms,
            'error' => $error,
            'checked_at' => now(),
        ]);

        $project->update([
            'last_check_at' => $check->checked_at,
            'status' => ! $ok ? 'down' : ($ms !== null && $ms > self::SLOW_MS ? 'degraded' : 'healthy'),
        ]);

        return $check;
    }

    /** @return array{0: bool, 1: ?int, 2: ?int, 3: ?string} */
    private function probe(string $url): array
    {
        // Re-check the address at run time: DNS may have changed since it was saved.
        if (Validator::make(['url' => $url], ['url' => [new PublicUrl]])->fails()) {
            return [false, null, null, PublicUrl::MESSAGE];
        }

        $started = hrtime(true);

        try {
            $response = Http::timeout(10)->connectTimeout(5)->withoutRedirecting()
                ->withUserAgent('VennMonitor/1.0')->get($url);
        } catch (Throwable $e) {
            return [false, null, null, 'No response'];
        }

        $ms = (int) round((hrtime(true) - $started) / 1_000_000);
        $code = $response->status();

        return [$code < 400, $code, $ms, $code < 400 ? null : "HTTP {$code}"];
    }
}
