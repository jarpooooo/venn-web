<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Monitoring\RunCheck;
use App\Http\Resources\CheckResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Real: stored checks and an on-demand check. TODO(real): scheduler runs checks on the interval. */
class CheckController extends ApiController
{
    public function index(Request $request, string $project): JsonResponse
    {
        $range = $request->validate(['range' => ['nullable', 'in:24h,7d,30d']])['range'] ?? '24h';
        $model = $this->ownedProject($request->user(), $project);
        $since = now()->sub(match ($range) {
            '7d' => '7 days',
            '30d' => '30 days',
            default => '24 hours',
        });

        $checks = $model->checks()->where('checked_at', '>=', $since)->latest('checked_at')->limit(500)->get();

        return $this->ok(CheckResource::collection($checks)->resolve($request), ['range' => $range]);
    }

    public function run(Request $request, string $project, RunCheck $runCheck): JsonResponse
    {
        $model = $this->ownedProject($request->user(), $project);

        if ($model->monitoring_paused_at !== null) {
            return response()->json(['message' => 'Monitoring is paused for this project.', 'errors' => (object) [], 'code' => 'paused'], 409);
        }

        $check = $runCheck($model);

        if ($check === null) {
            return response()->json([
                'message' => 'Deploy the project first. There is no address to check yet.',
                'errors' => (object) [],
                'code' => 'nothing_to_check',
            ], 422);
        }

        return $this->ok((new CheckResource($check))->resolve($request), status: 201);
    }
}
