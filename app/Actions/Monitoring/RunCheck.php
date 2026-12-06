<?php

namespace App\Actions\Monitoring;

use App\Exceptions\UnsafeUrl;
use App\Models\Check;
use App\Models\Project;
use App\Support\UrlSafetyGuard;
use Throwable;

/**
 * One uptime check: GET the project address (no redirects, 10 s), store the
 * result and update the project's status. Up = any answer below 400.
 */
class RunCheck
{
    public const SLOW_MS = 1500;

    public function __construct(private SyncIncident $syncIncident) {}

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

        ($this->syncIncident)($project, $check);

        return $check;
    }

    /** @return array{0: bool, 1: ?int, 2: ?int, 3: ?string} */
    private function probe(string $url): array
    {
        $started = hrtime(true);

        // UrlSafetyGuard re-checks the address now (DNS may have changed since it was
        // saved) and pins the request to that IP, so it cannot be rebound.
        try {
            $response = UrlSafetyGuard::fetch($url);
        } catch (UnsafeUrl $e) {
            return [false, null, null, $e->getMessage()];
        } catch (Throwable) {
            return [false, null, null, 'No response'];
        }

        $ms = (int) round((hrtime(true) - $started) / 1_000_000);
        $code = $response->status();

        return [$code < 400, $code, $ms, $code < 400 ? null : "HTTP {$code}"];
    }
}
