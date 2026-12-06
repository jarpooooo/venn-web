<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Runtimes of the user's GitHub projects. The version comes from package.json
 * "engines" at the last deploy; without it Vercel's default is shown.
 */
class RuntimeController extends ApiController
{
    public function __invoke(Request $request): JsonResponse
    {
        $items = Project::ownedBy($request->user())
            ->where('source', 'github')
            ->orderBy('name')
            ->get()
            ->map(fn (Project $p) => [
                'project' => ['id' => $p->public_id, 'name' => $p->name],
                'runtime' => 'node',
                'version' => $p->node_version ?? '22.x',
                'detected' => $p->node_version !== null,
            ])
            ->all();

        return $this->ok($items, ['default' => ['runtime' => 'node', 'version' => '22.x']]);
    }
}
