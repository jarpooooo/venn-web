<?php

namespace App\Services;

use App\Exceptions\DeployFailed;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Throwable;
use ZipArchive;

/**
 * Thin GitHub client: OAuth sign-in plus the public-repo reads Venn needs.
 * No access token is stored. Repos are read from GitHub's public API, which
 * also matches the product rule "public repos only".
 */
class GitHub
{
    /** Languages Venn can deploy (JS/static only). */
    public const MAX_ZIP_BYTES = 26_214_400;

    public const MAX_UNPACKED_BYTES = 52_428_800;

    public const MAX_FILES = 1500;

    public const SUPPORTED_LANGUAGES = ['JavaScript', 'TypeScript', 'HTML', 'CSS', 'Vue', 'Svelte', 'Astro'];

    public function configured(): bool
    {
        return filled(config('services.github.client_id')) && filled(config('services.github.client_secret'));
    }

    public function authorizeUrl(string $state): string
    {
        return 'https://github.com/login/oauth/authorize?'.http_build_query([
            'client_id' => config('services.github.client_id'),
            'redirect_uri' => config('services.github.redirect'),
            'scope' => 'read:user user:email',
            'state' => $state,
        ], encoding_type: PHP_QUERY_RFC3986);
    }

    /**
     * Trade the OAuth code for the signed-in GitHub user.
     *
     * @return array{id: string, login: string, name: ?string, email: ?string}|null email = primary verified one
     */
    public function userFromCode(string $code, bool $needEmail): ?array
    {
        try {
            $token = Http::acceptJson()->timeout(10)->post('https://github.com/login/oauth/access_token', [
                'client_id' => config('services.github.client_id'),
                'client_secret' => config('services.github.client_secret'),
                'code' => $code,
                'redirect_uri' => config('services.github.redirect'),
            ])->json('access_token');

            if (! $token) {
                return null;
            }

            $api = $this->api()->withToken($token);
            $profile = $api->get('/user');

            if (! $profile->ok() || ! $profile->json('id')) {
                return null;
            }

            $email = null;

            if ($needEmail) {
                $email = collect($api->get('/user/emails')->json() ?? [])
                    ->first(fn ($e) => ($e['primary'] ?? false) && ($e['verified'] ?? false))['email'] ?? null;
            }

            return [
                'id' => (string) $profile->json('id'),
                'login' => (string) $profile->json('login'),
                'name' => $profile->json('name'),
                'email' => $email ? strtolower($email) : null,
            ];
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Public repos of a user, newest push first.
     *
     * @return list<array<string, mixed>>
     */
    public function publicRepos(string $username): array
    {
        try {
            $response = $this->api()->get("/users/{$username}/repos", ['type' => 'owner', 'sort' => 'pushed', 'per_page' => 100]);
        } catch (Throwable) {
            return [];
        }

        if (! $response->ok()) {
            return [];
        }

        return collect($response->json())
            ->reject(fn ($r) => $r['private'] ?? false)
            ->map(fn ($r) => [
                'name' => $r['name'],
                'owner' => $r['owner']['login'],
                'full_name' => $r['full_name'],
                'language' => $r['language'] ?? 'Other',
                'default_branch' => $r['default_branch'] ?? 'main',
                'updated_at' => isset($r['pushed_at']) ? Carbon::parse($r['pushed_at'])->toIso8601ZuluString() : null,
                'supported' => in_array($r['language'] ?? null, self::SUPPORTED_LANGUAGES, true),
            ])
            ->values()->all();
    }

    /**
     * Branches of a public repo, default branch first. Null when the repo is missing or private.
     *
     * @return list<array{name: string, default: bool}>|null
     */
    public function branches(string $owner, string $repo): ?array
    {
        try {
            $info = $this->api()->get("/repos/{$owner}/{$repo}");

            if (! $info->ok() || $info->json('private')) {
                return null;
            }

            $default = $info->json('default_branch');
            $branches = $this->api()->get("/repos/{$owner}/{$repo}/branches", ['per_page' => 100]);
        } catch (Throwable) {
            return null;
        }

        if (! $branches->ok()) {
            return null;
        }

        return collect($branches->json())
            ->map(fn ($b) => ['name' => $b['name'], 'default' => $b['name'] === $default])
            ->sortByDesc('default')->values()->all();
    }

    /**
     * Download a public repo at a branch or commit, in memory.
     * Skips .git, node_modules and unsafe paths. Refuses oversized repos.
     *
     * @return array{sha: string, files: list<array{path: string, contents: string}>}
     *
     * @throws DeployFailed
     */
    public function snapshot(string $owner, string $repo, string $ref): array
    {
        try {
            $commit = $this->api()->get('/repos/'.$owner.'/'.$repo.'/commits/'.rawurlencode($ref));

            if (! $commit->ok() || ! $commit->json('sha')) {
                throw new DeployFailed("We couldn't find that public repository or branch.");
            }

            $sha = (string) $commit->json('sha');
            $zip = $this->api()->timeout(60)->get('/repos/'.$owner.'/'.$repo.'/zipball/'.$sha);
        } catch (ConnectionException) {
            throw new DeployFailed("GitHub didn't answer. Try again in a moment.");
        }

        if (! $zip->ok() || strlen($zip->body()) > self::MAX_ZIP_BYTES) {
            throw new DeployFailed($zip->ok() ? 'That repository is too big to deploy.' : "We couldn't download that repository.");
        }

        return ['sha' => $sha, 'files' => $this->readZip($zip->body())];
    }

    /** @return list<array{path: string, contents: string}> */
    private function readZip(string $bytes): array
    {
        $path = tempnam(sys_get_temp_dir(), 'venn');
        file_put_contents($path, $bytes);
        $zip = new ZipArchive;

        try {
            if ($zip->open($path) !== true) {
                throw new DeployFailed("We couldn't read that repository.");
            }

            $files = [];
            $total = 0;

            for ($i = 0; $i < $zip->numFiles; $i++) {
                $stat = $zip->statIndex($i);
                $name = $stat['name'];

                if (str_ends_with($name, '/')) {
                    continue;
                }

                // Drop the top folder GitHub adds ("owner-repo-sha/").
                $relative = substr($name, (int) strpos($name, '/') + 1);
                $segments = explode('/', $relative);

                if ($relative === '' || in_array('..', $segments, true) || in_array('.git', $segments, true) || in_array('node_modules', $segments, true) || str_starts_with($relative, '/')) {
                    continue;
                }

                $total += $stat['size'];

                if (count($files) >= self::MAX_FILES || $total > self::MAX_UNPACKED_BYTES) {
                    throw new DeployFailed('That repository is too big to deploy.');
                }

                $files[] = ['path' => $relative, 'contents' => (string) $zip->getFromIndex($i)];
            }
        } finally {
            $zip->close();
            @unlink($path);
        }

        if ($files === []) {
            throw new DeployFailed('That repository has no files to deploy.');
        }

        return $files;
    }

    private function api(): PendingRequest
    {
        return Http::baseUrl('https://api.github.com')
            ->when(config('services.github.token'), fn (PendingRequest $r, string $t) => $r->withToken($t))
            ->acceptJson()
            ->withHeaders(['X-GitHub-Api-Version' => '2022-11-28'])
            ->withUserAgent('Venn')
            ->timeout(10);
    }
}
