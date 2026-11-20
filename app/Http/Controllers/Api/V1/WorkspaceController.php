<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreWorkspaceRequest;
use App\Http\Requests\Api\V1\UpdateWorkspaceRequest;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;

class WorkspaceController extends ApiController
{
    public function index(): JsonResponse
    {
        // TODO(real): workspaces owned by the user.
        return $this->paginated(Mock::workspaces());
    }

    public function store(StoreWorkspaceRequest $request): JsonResponse
    {
        // TODO(real): create workspace owned by user.
        return $this->ok(Mock::newWorkspace($request->validated()), status: 201);
    }

    public function show(string $workspace): JsonResponse
    {
        return $this->ok($this->findOr404(Mock::workspace($workspace)));
    }

    public function update(UpdateWorkspaceRequest $request, string $workspace): JsonResponse
    {
        // TODO(real): persist name.
        return $this->ok(array_merge($this->findOr404(Mock::workspace($workspace)), $request->validated()));
    }
}
