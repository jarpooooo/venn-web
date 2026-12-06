<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\CheckMetrics;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Real: response time, uptime and error rate from the stored checks. */
class MetricController extends ApiController
{
    public function __invoke(Request $request, string $project): JsonResponse
    {
        $range = $request->validate(['range' => ['nullable', 'in:24h,7d,30d']])['range'] ?? '24h';
        $model = $this->ownedProject($request->user(), $project);
        $result = CheckMetrics::for($model, $range);

        return $this->ok($result['series'], ['range' => $range, ...$result['summary']]);
    }
}
