<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckController extends ApiController
{
    public function index(Request $request, string $project): JsonResponse
    {
        $range = $request->validate(['range' => ['nullable', 'in:24h,7d,30d']])['range'] ?? '24h';
        $this->findOr404(Mock::project($project));

        // TODO(real): stored check results.
        return $this->ok(Mock::checks($project, $range), ['range' => $range]);
    }

    public function run(string $project): JsonResponse
    {
        $this->findOr404(Mock::project($project));

        // TODO(real): HTTP check now, store result.
        return $this->ok(Mock::freshCheck(), status: 201);
    }
}
