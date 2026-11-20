<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IncidentController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $request->validate(['status' => ['nullable', 'in:open,resolved']]);

        // TODO(real): query incidents.
        $items = collect(Mock::incidents())
            ->when($request->filled('status'), fn ($c) => $c->where('status', $request->input('status')))
            ->values()->all();

        return $this->paginated($items);
    }

    public function show(string $incident): JsonResponse
    {
        return $this->ok($this->findOr404(Mock::incident($incident)));
    }

    public function acknowledge(string $incident): JsonResponse
    {
        $item = $this->findOr404(Mock::incident($incident));

        // TODO(real): set acknowledged_at.
        return $this->ok(array_merge($item, ['acknowledged_at' => now()->utc()->toIso8601ZuluString()]));
    }

    public function resolve(string $incident): JsonResponse
    {
        $item = $this->findOr404(Mock::incident($incident));

        // TODO(real): set resolved_at, notify.
        return $this->ok(array_merge($item, ['status' => 'resolved', 'resolved_at' => now()->utc()->toIso8601ZuluString()]));
    }
}
