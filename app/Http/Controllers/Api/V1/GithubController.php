<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Project;
use App\Services\GitHub;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/** Public repos of the connected GitHub user, read from GitHub's public API. */
class GithubController extends ApiController
{
    public function repos(Request $request, GitHub $github): JsonResponse
    {
        $request->validate(['search' => ['nullable', 'string', 'max:100']]);

        $username = $request->user()->github_username;

        if (! $username) {
            return $this->paginated([], meta: ['connected' => false]);
        }

        $imported = Project::ownedBy($request->user())->whereNotNull('repo_full_name')
            ->pluck('repo_full_name')->map(fn (string $r) => strtolower($r))->all();
        $search = strtolower((string) $request->input('search'));

        $items = collect(self::repoList($github, $username))
            ->when($search !== '', fn ($c) => $c->filter(fn ($r) => str_contains(strtolower($r['name']), $search)))
            ->map(fn ($r) => [...$r, 'imported' => in_array(strtolower($r['full_name']), $imported, true)])
            ->values()->all();

        return $this->paginated($items, meta: ['connected' => true]);
    }

    public function branches(GitHub $github, string $owner, string $repo): JsonResponse
    {
        $branches = $github->branches($owner, $repo);

        if ($branches === null) {
            return response()->json(['message' => 'We could not find that public repository.', 'errors' => (object) []], 404);
        }

        return $this->ok($branches, ['repo' => "{$owner}/{$repo}"]);
    }

    /**
     * One minute cache: GitHub allows 60 unauthenticated calls an hour per IP.
     *
     * @return list<array<string, mixed>>
     */
    public static function repoList(GitHub $github, string $username): array
    {
        return Cache::remember('github.repos.'.strtolower($username), 60, fn () => $github->publicRepos($username));
    }
}
