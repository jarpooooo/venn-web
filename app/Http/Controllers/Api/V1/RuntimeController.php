<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Runtimes of the user's GitHub projects. MOCK: until Venn reads the repo
 * (.nvmrc / package.json engines), every project shows the default runtime,
 * marked meta.sample. TODO(real): detect from the repo on import.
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
                'version' => '22.x',
                'detected' => false,
            ])
            ->all();

        return $this->ok($items, ['sample' => true, 'default' => ['runtime' => 'node', 'version' => '22.x']]);
    }
}
