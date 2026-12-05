<?php

namespace App\Http\Resources;

use App\Models\Check;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Check
 */
class CheckResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'checked_at' => $this->checked_at?->toIso8601ZuluString(),
            'ok' => $this->ok,
            'status_code' => $this->status_code,
            'response_time_ms' => $this->response_ms,
            'error' => $this->error,
        ];
    }
}
