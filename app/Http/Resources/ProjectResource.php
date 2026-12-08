<?php

namespace App\Http\Resources;

use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A project as the UI needs it. `state` is what the status dot shows:
 * pending (no check yet, W12b), paused (W24), never_deployed (import without
 * a deploy), or the last check result (healthy/degraded/down/building).
 *
 * @mixin Project
 */
class ProjectResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $latest = $this->relationLoaded('latestDeployment') ? $this->latestDeployment : null;

        return [
            'id' => $this->public_id,
            'name' => $this->name,
            'initials' => self::initials($this->name),
            'source' => $this->source,
            'url' => $this->url,
            'repo' => $this->repo_full_name,
            'node_version' => $this->node_version,
            'branch' => $this->branch,
            'environment' => $this->environment,
            'status' => $this->status,
            'state' => $this->state(),
            'monitoring' => [
                'interval_minutes' => $this->interval_minutes,
                'alert_failed_checks' => $this->alert_failed_checks,
                'paused' => $this->monitoring_paused_at !== null,
            ],
            'last_check_at' => $this->last_check_at?->toIso8601ZuluString(),
            'deployments_count' => $this->whenCounted('deployments'),
            // Address visitors reach now (newest live deploy), even while a newer one is queued.
            'live_url' => $this->source === 'url'
                ? $this->url
                : ($this->relationLoaded('liveDeployment') ? $this->liveDeployment?->url : $this->liveDeployment()->value('url')),
            'latest_deployment' => $latest ? (new DeploymentResource($latest))->resolve($request) : null,
            'suspended_at' => $this->suspended_at?->toIso8601ZuluString(),
            'created_at' => $this->created_at?->toIso8601ZuluString(),
        ];
    }

    private function state(): string
    {
        if ($this->suspended_at !== null) {
            return 'suspended';
        }

        if ($this->monitoring_paused_at !== null) {
            return 'paused';
        }

        // Lists load withCount('deployments'); single lookups fall back to one query.
        $hasDeploys = $this->deployments_count !== null
            ? $this->deployments_count > 0
            : $this->deployments()->exists();

        if ($this->source === 'github' && ! $hasDeploys) {
            return 'never_deployed';
        }

        if ($this->last_check_at === null) {
            return 'pending';
        }

        return $this->status;
    }

    public static function initials(string $name): string
    {
        $parts = preg_split('/[\s\-_.]+/', trim($name)) ?: [];
        $letters = array_map(fn (string $p) => mb_substr($p, 0, 1), array_filter($parts));

        return mb_strtoupper(implode('', array_slice($letters, 0, 2)) ?: '?');
    }
}
