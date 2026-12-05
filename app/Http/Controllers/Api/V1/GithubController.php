<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Project;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GithubController extends ApiController
{
    public function repos(Request $request): JsonResponse
    {
        $request->validate(['search' => ['nullable', 'string', 'max:100']]);

        // MOCK: GitHub OAuth is not built, so the repo list is sample data.
        // `imported` is real: it checks the user's own projects.
        // TODO(real): GitHub API, public repos of the connected user.
        $imported = Project::ownedBy($request->user())->whereNotNull('repo_full_name')
            ->pluck('repo_full_name')->map(fn (string $r) => strtolower($r))->all();
        $search = strtolower((string) $request->input('search'));
        $items = collect(Mock::repos())
            ->when($search !== '', fn ($c) => $c->filter(fn ($r) => str_contains($r['name'], $search)))
            ->map(fn ($r) => [...$r, 'imported' => in_array(strtolower($r['owner'].'/'.$r['name']), $imported, true)])
            ->values()->all();

        return $this->paginated($items, meta: ['sample' => true]);
    }

    public function branches(string $owner, string $repo): JsonResponse
    {
        // TODO(real): GitHub API branches.
        return $this->ok(Mock::branches($owner, $repo), ['repo' => "{$owner}/{$repo}"]);
    }
}
