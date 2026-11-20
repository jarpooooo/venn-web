<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\Mock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GithubController extends ApiController
{
    public function repos(Request $request): JsonResponse
    {
        $request->validate(['search' => ['nullable', 'string', 'max:100']]);

        // TODO(real): GitHub API, public repos of the connected user.
        $search = strtolower((string) $request->input('search'));
        $items = collect(Mock::repos())
            ->when($search !== '', fn ($c) => $c->filter(fn ($r) => str_contains($r['name'], $search)))
            ->values()->all();

        return $this->paginated($items);
    }

    public function branches(string $owner, string $repo): JsonResponse
    {
        // TODO(real): GitHub API branches.
        return $this->ok(Mock::branches($owner, $repo), ['repo' => "{$owner}/{$repo}"]);
    }
}
