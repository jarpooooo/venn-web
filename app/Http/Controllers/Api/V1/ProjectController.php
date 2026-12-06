<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\DeleteProjectRequest;
use App\Http\Requests\Api\V1\StoreProjectRequest;
use App\Http\Requests\Api\V1\UpdateProjectRequest;
use App\Http\Resources\CheckResource;
use App\Http\Resources\DeploymentResource;
use App\Http\Resources\IncidentResource;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\User;
use App\Services\Vercel;
use App\Services\WorkspaceLimits;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

/** Real: projects in the user's workspaces. */
class ProjectController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'in:pending,paused,never_deployed,healthy,degraded,down,building'],
        ]);

        $items = self::listQuery($request->user())
            ->when($validated['search'] ?? null, fn (Builder $q, string $s) => $q->where('name', 'like', '%'.addcslashes($s, '%_').'%'))
            ->get()
            ->map(fn (Project $p) => (new ProjectResource($p))->resolve($request))
            ->when($validated['state'] ?? null, fn ($c, string $state) => $c->where('state', $state))
            ->values()
            ->all();

        return $this->paginated($items);
    }

    public function store(StoreProjectRequest $request, WorkspaceLimits $limits): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        // W11i: deploying needs a verified email; monitoring a URL does not.
        if ($data['source'] === 'github' && ! $user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Verify your email to deploy.', 'errors' => (object) []], 403);
        }

        $project = $limits->createProject($this->currentWorkspace($user), [
            'source' => $data['source'],
            'name' => $data['name'],
            'url' => $data['source'] === 'url' ? $data['url'] : null,
            'interval_minutes' => $data['interval_minutes'] ?? 5,
            'repo_full_name' => $data['source'] === 'github' ? $data['repo'] : null,
            'branch' => $data['source'] === 'github' ? $data['branch'] : null,
            'environment' => $data['environment'] ?? 'production',
            'alert_failed_checks' => 3,
        ]);

        // TODO(real): create the Vercel project for GitHub imports (first deploy stays manual).
        return $this->ok($this->payload($request, $project), status: 201);
    }

    public function show(Request $request, string $project): JsonResponse
    {
        return $this->ok($this->payload($request, $this->ownedProject($request->user(), $project)));
    }

    public function update(UpdateProjectRequest $request, string $project, WorkspaceLimits $limits): JsonResponse
    {
        $model = $this->ownedProject($request->user(), $project);
        $data = $request->validated();

        if (array_key_exists('interval_minutes', $data)) {
            $limits->changeInterval($model, (int) $data['interval_minutes']);
        }

        if (array_key_exists('paused', $data)) {
            $model->monitoring_paused_at = $data['paused'] ? ($model->monitoring_paused_at ?? now()) : null;
        }

        $model->fill(collect($data)->only(['name', 'alert_failed_checks', 'branch', 'environment'])->all())->save();

        return $this->ok($this->payload($request, $model->refresh()));
    }

    /** W24b: type the project name to confirm. Soft delete. */
    public function destroy(DeleteProjectRequest $request, string $project, Vercel $vercel): JsonResponse
    {
        $model = $this->ownedProject($request->user(), $project);

        if ($request->validated('confirm') !== $model->name) {
            return response()->json([
                'message' => 'Type the project name exactly to confirm.',
                'errors' => ['confirm' => ['Type the project name exactly to confirm.']],
            ], 422);
        }

        if ($model->vercel_project_id && $vercel->configured()) {
            try {
                $vercel->deleteProject($model->vercel_project_id);
            } catch (Throwable $e) {
                Log::warning('Could not remove the Vercel project', ['project' => $model->public_id, 'error' => $e->getMessage()]);
            }
        }

        $model->delete();

        return $this->noContent();
    }

    /** W12: project, latest deploy, real checks and incidents. */
    public function overview(Request $request, string $project): JsonResponse
    {
        $model = $this->ownedProject($request->user(), $project);
        $model->load(['latestDeployment', 'liveDeployment'])->loadCount('deployments');

        return $this->ok([
            'project' => (new ProjectResource($model))->resolve($request),
            'latest_deployment' => $model->latestDeployment ? (new DeploymentResource($model->latestDeployment))->resolve($request) : null,
            'recent_checks' => CheckResource::collection($model->checks()->latest('checked_at')->limit(30)->get())->resolve($request),
            'recent_incidents' => IncidentResource::collection($model->incidents()->latest('started_at')->limit(5)->get())->resolve($request),
        ]);
    }

    /** @return Builder<Project> */
    public static function listQuery(User $user): Builder
    {
        return Project::ownedBy($user)
            ->withCount('deployments')
            ->with(['latestDeployment', 'liveDeployment'])
            ->latest('id');
    }

    /** @return array<string, mixed> */
    private function payload(Request $request, Project $project): array
    {
        return (new ProjectResource($project->loadCount('deployments')->load(['latestDeployment', 'liveDeployment'])))->resolve($request);
    }
}
