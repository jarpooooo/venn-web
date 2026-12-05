<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Deployment;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;

abstract class ApiController extends Controller
{
    protected function ok(mixed $data, array $meta = [], int $status = 200): JsonResponse
    {
        return response()->json(['data' => $data, 'meta' => (object) $meta], $status);
    }

    /** Paginate a mock array. TODO(real): use Eloquent paginate(). */
    protected function paginated(array $items, int $perPage = 20, array $meta = []): JsonResponse
    {
        $page = max(1, (int) request('page', 1));
        $perPage = min(100, max(1, (int) request('per_page', $perPage)));

        return $this->ok(
            array_values(array_slice($items, ($page - 1) * $perPage, $perPage)),
            [...$meta, 'page' => $page, 'per_page' => $perPage, 'total' => count($items)],
        );
    }

    protected function noContent(): JsonResponse
    {
        return response()->json(null, 204);
    }

    protected function findOr404(?array $item): array
    {
        abort_if($item === null, 404, 'Not found.');

        return $item;
    }

    /** A project in one of the user's workspaces, else 404 (never 403). */
    protected function ownedProject(User $user, string $publicId): Project
    {
        return Project::ownedBy($user)->where('public_id', $publicId)
            ->firstOr(fn () => abort(404, 'Not found.'));
    }

    /** A deployment of one of the user's projects, else 404. */
    protected function ownedDeployment(User $user, string $publicId): Deployment
    {
        return Deployment::ownedBy($user)->where('public_id', $publicId)
            ->firstOr(fn () => abort(404, 'Not found.'));
    }

    /** New projects go to the current workspace (personal first). */
    protected function currentWorkspace(User $user): Workspace
    {
        return $user->currentWorkspace() ?? abort(409, 'Create a workspace first.');
    }
}
