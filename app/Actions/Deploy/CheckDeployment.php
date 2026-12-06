<?php

namespace App\Actions\Deploy;

use App\Jobs\PollDeployment;
use App\Models\Deployment;
use App\Services\Vercel;
use Illuminate\Support\Facades\Log;
use Throwable;

/** One look at a building deployment: ready, failed, or check again soon. */
class CheckDeployment
{
    public function __construct(private Vercel $vercel) {}

    public function __invoke(Deployment $deployment, int $deadline): void
    {
        if ($deployment->status !== 'building' || ! $deployment->vercel_deployment_id) {
            return;
        }

        try {
            $status = $this->vercel->status($deployment->vercel_deployment_id);
        } catch (Throwable $e) {
            // A blip on Vercel's side is not a failed deploy: look again until the deadline.
            Log::warning('Vercel status check failed', ['deployment' => $deployment->public_id, 'error' => $e->getMessage()]);
            $status = ['state' => 'BUILDING', 'url' => null, 'error' => null];
        }

        match (true) {
            $status['state'] === 'READY' && $status['url'] !== null => $this->finish($deployment, 'ready', $status),
            in_array($status['state'], ['ERROR', 'CANCELED'], true) => $this->finish($deployment, 'failed', $status),
            time() >= $deadline => $this->timeOut($deployment),
            default => PollDeployment::dispatch($deployment->id, $deadline)->delay(8),
        };
    }

    /** @param  array{state: string, url: ?string, error: ?string}  $status */
    private function finish(Deployment $deployment, string $result, array $status): void
    {
        try {
            foreach (array_slice($this->vercel->events($deployment->vercel_deployment_id), -300) as $event) {
                $deployment->logs()->create(['level' => $event['level'], 'message' => mb_substr($event['text'], 0, 2000), 'logged_at' => now()]);
            }
        } catch (Throwable) {
            // Logs are nice to have; the result is what matters.
        }

        if ($result === 'failed') {
            $deployment->logs()->create(['level' => 'error', 'message' => $status['error'] ?? 'The build failed on Vercel.', 'logged_at' => now()]);
        } else {
            $deployment->logs()->create(['level' => 'info', 'message' => 'Deployment is live.', 'logged_at' => now()]);
        }

        $deployment->update([
            'status' => $result,
            'url' => $result === 'ready' ? $status['url'] : null,
            'finished_at' => now(),
        ]);
    }

    private function timeOut(Deployment $deployment): void
    {
        $deployment->logs()->create(['level' => 'error', 'message' => 'The build took too long, so Venn stopped waiting.', 'logged_at' => now()]);
        $deployment->update(['status' => 'failed', 'finished_at' => now()]);
    }
}
