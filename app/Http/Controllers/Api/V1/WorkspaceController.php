<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreWorkspaceRequest;
use App\Http\Requests\Api\V1\UpdateWorkspaceRequest;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
