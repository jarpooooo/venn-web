<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Thin GitHub client: OAuth sign-in plus the public-repo reads Venn needs.
 * No access token is stored. Repos are read from GitHub's public API, which
 * also matches the product rule "public repos only".
 */
class GitHub
{
    /** Languages Venn can deploy (JS/static only). */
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

    private function api(): PendingRequest
    {
        return Http::baseUrl('https://api.github.com')
            ->acceptJson()
            ->withHeaders(['X-GitHub-Api-Version' => '2022-11-28'])
            ->withUserAgent('Venn')
            ->timeout(10);
    }
}
