<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreDeploymentRequest;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeploymentController extends ApiController
{
    public function index(): JsonResponse
    {
        // TODO(real): deployments across workspace projects.
        return $this->paginated(Mock::deployments());
    }

    public function forProject(string $project): JsonResponse
    {
        $this->findOr404(Mock::project($project));

        return $this->paginated(Mock::deploymentsFor($project));
    }

    public function store(StoreDeploymentRequest $request, string $project): JsonResponse
    {
        $project = $this->findOr404(Mock::project($project));

        // W13d: deploying needs a verified email.
        if (! $request->user()->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Verify your email to deploy.',
                'errors' => (object) [],
            ], 403);
        }

        // TODO(real): enforce the daily deploy limit (W13b) and dispatch the Vercel job.
        return $this->ok(Mock::queuedDeployment($project, $request->validated()), status: 202);
    }

    public function show(string $deployment): JsonResponse
    {
        return $this->ok($this->findOr404(Mock::deployment($deployment)));
    }

    public function logs(Request $request, string $deployment): JsonResponse
    {
        $request->validate(['level' => ['nullable', 'in:info,warn,error']]);
        $this->findOr404(Mock::deployment($deployment));

        // TODO(real): Vercel deployment events.
        return $this->ok(Mock::logs($deployment, $request->input('level')), ['deployment_id' => $deployment]);
    }

    public function rollback(string $deployment): JsonResponse
    {
        $deployment = $this->findOr404(Mock::deployment($deployment));

        // TODO(real): Vercel rollback (deferred, mock only).
        return $this->ok(Mock::rollback($deployment), status: 202);
    }
}
