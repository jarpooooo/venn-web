<?php

namespace App\Http\Resources;

use App\Models\Deployment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Deployment
 */
class DeploymentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'project' => $this->whenLoaded('project', fn () => [
                'id' => $this->project->public_id,
                'name' => $this->project->name,
            ]),
            'environment' => $this->environment,
            'branch' => $this->branch,
            'commit_sha' => $this->commit_sha,
            'status' => $this->status,
            'url' => $this->url,
            // Only queued deploys wait in line (shared Vercel account).
            'queue_ahead' => $this->status === 'queued'
                ? Deployment::where('status', 'queued')->where('id', '<', $this->getKey())->count()
                : null,
            'triggered_by' => $this->whenLoaded('triggeredBy', fn () => $this->triggeredBy?->name),
            'rolled_back_from' => $this->rolled_back_from_id !== null,
            'created_at' => $this->created_at?->toIso8601ZuluString(),
            'finished_at' => $this->finished_at?->toIso8601ZuluString(),
        ];
    }
}
