<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MetricController extends ApiController
{
    public function __invoke(Request $request, string $project): JsonResponse
    {
        $range = $request->validate(['range' => ['nullable', 'in:24h,7d,30d']])['range'] ?? '24h';
        $this->findOr404(Mock::project($project));

        // TODO(real): aggregate checks.
        return $this->ok(Mock::metrics($range), ['range' => $range]);
    }
}
