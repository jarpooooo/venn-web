<?php

namespace App\Http\Resources;

use App\Models\Incident;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Incident
 */
class IncidentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'title' => $this->title,
            'status' => $this->status,
            'project' => $this->whenLoaded('project', fn () => [
                'id' => $this->project->public_id,
                'name' => $this->project->name,
            ]),
            'deployment_id' => $this->whenLoaded('deployment', fn () => $this->deployment?->public_id),
            'started_at' => $this->started_at?->toIso8601ZuluString(),
            'acknowledged_at' => $this->acknowledged_at?->toIso8601ZuluString(),
            'resolved_at' => $this->resolved_at?->toIso8601ZuluString(),
        ];
    }
}
