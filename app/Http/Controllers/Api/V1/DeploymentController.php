<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreDeploymentRequest;
use App\Http\Resources\DeploymentResource;
use App\Jobs\RunDeployment;
use App\Models\Deployment;
use App\Models\DeploymentLog;
use App\Services\Vercel;
use App\Services\WorkspaceLimits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Real: deployment records. A new deploy is "queued" until the queue worker
 * runs RunDeployment (GitHub zip -> Vercel files -> PollDeployment).
 */
class DeploymentController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $items = Deployment::ownedBy($request->user())
            ->with(['project', 'triggeredBy'])
            ->latest('id')
            ->get();

        return $this->paginated(DeploymentResource::collection($items)->resolve($request));
    }

    public function forProject(Request $request, string $project): JsonResponse
    {
        $model = $this->ownedProject($request->user(), $project);
        $items = $model->deployments()->with(['project', 'triggeredBy'])->latest('id')->get();

        return $this->paginated(DeploymentResource::collection($items)->resolve($request));
    }

    /** W13: manual deploy. Verified email + daily limit (W13b, W13d). */
    public function store(StoreDeploymentRequest $request, string $project, WorkspaceLimits $limits): JsonResponse
    {
        $user = $request->user();
        $model = $this->ownedProject($user, $project);

        if (! $user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Verify your email to deploy.', 'errors' => (object) []], 403);
        }

        if ($model->suspended_at !== null) {
            return response()->json([
                'message' => 'This project is suspended. You cannot deploy it.',
                'errors' => (object) [],
                'code' => 'suspended',
            ], 422);
        }

        if ($model->source !== 'github') {
            return response()->json([
                'message' => 'This project only monitors a URL. There is nothing to deploy.',
                'errors' => (object) [],
                'code' => 'not_deployable',
            ], 422);
        }

        $deployment = $limits->queueDeployment($model, $user, [
            'environment' => $request->validated('environment'),
            'branch' => $request->validated('branch') ?? $model->branch ?? 'main',
        ]);

        RunDeployment::dispatch($deployment->id);

        return $this->ok($this->payload($request, $deployment), status: 202);
    }

    public function show(Request $request, string $deployment): JsonResponse
    {
        return $this->ok($this->payload($request, $this->ownedDeployment($request->user(), $deployment)));
    }

    public function logs(Request $request, string $deployment): JsonResponse
    {
        $level = $request->validate(['level' => ['nullable', 'in:info,warn,error']])['level'] ?? null;
        $model = $this->ownedDeployment($request->user(), $deployment);

        $logs = $model->logs()
            ->when($level, fn ($q, string $l) => $q->where('level', $l))
            ->orderBy('logged_at')
            ->get()
            ->map(fn (DeploymentLog $log) => [
                'id' => $log->public_id,
                'timestamp' => $log->logged_at->toIso8601ZuluString(),
                'level' => $log->level,
                'message' => $log->message,
            ]);

        return $this->ok($logs->all(), ['deployment_id' => $model->public_id]);
    }

    /** Cancel a deploy that waits in the queue (W13c) or is building. */
    public function cancel(Request $request, string $deployment, Vercel $vercel): JsonResponse
    {
        $model = $this->ownedDeployment($request->user(), $deployment);

        if ($model->status === 'building') {
            return $this->stopBuild($model, $vercel);
        }

        if ($model->status !== 'queued') {
            return response()->json(['message' => 'Only queued or building deploys can be cancelled.', 'errors' => (object) []], 409);
        }

        $model->delete();

        return $this->noContent();
    }

    /**
     * Queue a redeploy of an older, finished deployment. Counts as a deploy.
     * It rebuilds that exact commit; Vercel instant rollback is not used.
     */
    public function rollback(Request $request, string $deployment, WorkspaceLimits $limits): JsonResponse
    {
        $user = $request->user();
        $target = $this->ownedDeployment($user, $deployment);

        if (! $user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Verify your email to deploy.', 'errors' => (object) []], 403);
        }

        if ($target->status !== 'ready') {
            return response()->json(['message' => 'Only a deployment that went live can be rolled back to.', 'errors' => (object) []], 409);
        }

        $queued = $limits->queueDeployment($target->project, $user, [
            'environment' => $target->environment,
            'branch' => $target->branch,
            'commit_sha' => $target->commit_sha,
            'rolled_back_from_id' => $target->id,
        ]);

        RunDeployment::dispatch($queued->id);

        return $this->ok($this->payload($request, $queued), status: 202);
    }

    /** The build is stopped at Vercel and the deploy is kept as failed, so its logs stay. */
    private function stopBuild(Deployment $deployment, Vercel $vercel): JsonResponse
    {
        if ($deployment->vercel_deployment_id) {
            try {
                $vercel->cancelDeployment($deployment->vercel_deployment_id);
            } catch (Throwable $e) {
                Log::warning('Could not cancel the Vercel build', ['deployment' => $deployment->public_id, 'error' => $e->getMessage()]);
            }
        }

        $deployment->logs()->create(['level' => 'warn', 'message' => 'Cancelled by you.', 'logged_at' => now()]);
        $deployment->update(['status' => 'failed', 'finished_at' => now()]);

        return $this->noContent();
    }

    /** @return array<string, mixed> */
    private function payload(Request $request, Deployment $deployment): array
    {
        return (new DeploymentResource($deployment->load(['project', 'triggeredBy'])))->resolve($request);
    }
}
