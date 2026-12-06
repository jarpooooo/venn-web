<?php

namespace App\Actions\Monitoring;

use App\Mail\IncidentOpenedMail;
use App\Models\Check;
use App\Models\Incident;
use App\Models\Project;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * After every check: open an incident when the last N checks all failed
 * (N = project alert rule), resolve it when the site answers again.
 * One incident per outage; one email per incident.
 */
class SyncIncident
{
    private const ACTIVE = ['open', 'acknowledged'];

    public function __invoke(Project $project, Check $check): void
    {
        $active = $project->incidents()->whereIn('status', self::ACTIVE);

        if ($check->ok) {
            $active->update(['status' => 'resolved', 'resolved_at' => now()]);

            return;
        }

        if ($active->exists() || ! $this->failedInARow($project)) {
            return;
        }

        $incident = $project->incidents()->create([
            'title' => "{$project->name} is down",
            'status' => 'open',
            'started_at' => now(),
        ]);

        $this->notifyOwner($project, $incident);
    }

    private function failedInARow(Project $project): bool
    {
        $needed = max(1, (int) $project->alert_failed_checks);
        $latest = $project->checks()->latest('checked_at')->latest('id')->limit($needed)->pluck('ok');

        return $latest->count() === $needed && $latest->every(fn ($ok) => ! $ok);
    }

    /** In-app alert is the incident itself; email only if the owner turned it on and verified. */
    private function notifyOwner(Project $project, Incident $incident): void
    {
        $owner = $project->workspace->owner;

        if (! $owner->hasVerifiedEmail() || ! ($owner->notificationSetting?->email ?? true)) {
            return;
        }

        try {
            Mail::to($owner->email)->send(new IncidentOpenedMail($incident, $project));
        } catch (Throwable $e) {
            Log::warning('Incident mail failed', ['incident' => $incident->public_id, 'error' => $e->getMessage()]);
        }
    }
}
