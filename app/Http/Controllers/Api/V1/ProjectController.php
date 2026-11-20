<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreProjectRequest;
use App\Http\Requests\Api\V1\UpdateProjectRequest;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:healthy,degraded,down,building'],
        ]);

        // TODO(real): query projects in current workspace.
        $search = strtolower((string) $request->input('search'));
        $items = collect(Mock::projects())
            ->when($search !== '', fn ($c) => $c->filter(fn ($p) => str_contains($p['name'], $search)))
            ->when($request->filled('status'), fn ($c) => $c->where('status', $request->input('status')))
            ->values()->all();

        return $this->paginated($items);
    }

    public function store(StoreProjectRequest $request): JsonResponse
    {
        // W11i: deploying needs a verified email; monitoring a URL does not.
        if ($request->validated('source') === 'github' && ! $request->user()->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Verify your email to deploy.',
                'errors' => (object) [],
            ], 403);
        }

        // TODO(real): create project, default alert rule, first deploy via Vercel API.
        return $this->ok(Mock::newProject($request->validated()), status: 201);
    }

    public function show(string $project): JsonResponse
    {
        return $this->ok($this->findOr404(Mock::project($project)));
    }

    public function update(UpdateProjectRequest $request, string $project): JsonResponse
    {
        // TODO(real): persist changes.
        return $this->ok(array_merge($this->findOr404(Mock::project($project)), $request->validated()));
    }

    public function destroy(string $project): JsonResponse
    {
        $this->findOr404(Mock::project($project));

        // TODO(real): delete project + Vercel project.
        return $this->noContent();
    }

    public function overview(string $project): JsonResponse
    {
        $this->findOr404(Mock::project($project));

        return $this->ok(Mock::overview($project));
    }
}
