<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * MOCK: request/latency/error metrics need the Vercel log drain, which does
 * not exist yet. The project lookup is real; the numbers are sample data and
 * say so in meta.sample. TODO(real): Vercel metrics.
 */
class MetricController extends ApiController
{
    public function __invoke(Request $request, string $project): JsonResponse
    {
        $range = $request->validate(['range' => ['nullable', 'in:24h,7d,30d']])['range'] ?? '24h';
        $this->ownedProject($request->user(), $project);

        return $this->ok(Mock::metrics($range), ['range' => $range, 'sample' => true]);
    }
}
