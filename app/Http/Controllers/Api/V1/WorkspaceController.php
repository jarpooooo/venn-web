<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Deploy\RemoveVercelProjects;
use App\Http\Requests\Api\V1\StoreWorkspaceRequest;
use App\Http\Requests\Api\V1\UpdateWorkspaceRequest;
use App\Http\Resources\CheckResource;
use App\Http\Resources\DeploymentResource;
use App\Http\Resources\IncidentResource;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Real: workspaces owned by the signed-in user (single owner, no members). */
class WorkspaceController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $items = $request->user()->workspaces()->withCount('projects')->oldest('id')->get();

        return $this->paginated($items->map(fn (Workspace $w) => $this->payload($w))->all());
    }

    public function store(StoreWorkspaceRequest $request): JsonResponse
    {
        $workspace = $request->user()->workspaces()->create([
            'type' => $request->validated('type'),
            'name' => $request->validated('name'),
            'slug' => Workspace::uniqueSlug($request->validated('name')),
        ]);

        return $this->ok($this->payload($workspace), status: 201);
    }

    public function show(Request $request, string $workspace): JsonResponse
    {
        return $this->ok($this->payload($this->owned($request, $workspace)));
    }

    public function update(UpdateWorkspaceRequest $request, string $workspace): JsonResponse
    {
        $model = $this->owned($request, $workspace);
        $model->update($request->validated());

        return $this->ok($this->payload($model));
    }

    /** A copy of the workspace as one JSON file: projects, deploys, incidents, recent checks. */
    public function export(Request $request, string $workspace): StreamedResponse
    {
        $model = $this->owned($request, $workspace);
        $projects = $model->projects()->with(['deployments.triggeredBy', 'incidents.project'])->get();

        $payload = [
            'exported_at' => now()->toIso8601ZuluString(),
            'workspace' => MeController::workspacePayload($model),
            'projects' => $projects->map(fn (Project $p) => [
                'project' => (new ProjectResource($p))->resolve($request),
                'deployments' => DeploymentResource::collection($p->deployments)->resolve($request),
                'incidents' => IncidentResource::collection($p->incidents)->resolve($request),
                'checks' => CheckResource::collection($p->checks()->latest('checked_at')->limit(2000)->get())->resolve($request),
            ])->all(),
        ];

        return response()->streamDownload(
            fn () => print json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
            "venn-{$model->slug}.json",
            ['Content-Type' => 'application/json'],
        );
    }

    /** Only team workspaces can go; the personal one leaves with the account. */
    public function destroy(Request $request, string $workspace, RemoveVercelProjects $removeVercel): JsonResponse
    {
        $model = $this->owned($request, $workspace);

        if ($model->type === 'personal') {
            return response()->json(['message' => 'Your personal workspace goes away with your account.', 'errors' => (object) []], 409);
        }

        if ($request->input('confirm') !== $model->name) {
            return response()->json([
                'message' => 'Type the workspace name exactly to confirm.',
                'errors' => ['confirm' => ['Type the workspace name exactly to confirm.']],
            ], 422);
        }

        $removeVercel($model->projects()->get());
        $model->delete();

        return $this->noContent();
    }

    /** 404 (not 403) for other people's workspaces, so ids can't be probed. */
    private function owned(Request $request, string $publicId): Workspace
    {
        return $request->user()->workspaces()->withCount('projects')
            ->where('public_id', $publicId)->firstOr(fn () => abort(404, 'Not found.'));
    }

    /** @return array<string, mixed> */
    private function payload(Workspace $w): array
    {
        return [
            ...MeController::workspacePayload($w),
            'projects_count' => $w->projects_count ?? $w->projects()->count(),
        ];
    }
}
