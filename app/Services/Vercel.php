<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

/**
 * Vercel REST API for the one Venn-owned account. Every call throws on an
 * HTTP error; callers turn that into a readable deploy log.
 */
class Vercel
{
    public function configured(): bool
    {
        return filled(config('services.vercel.token'));
    }

    /** Vercel project name for a Venn project: venn-prj-abc123. */
    public static function projectName(string $publicId): string
    {
        return 'venn-'.strtolower(str_replace('_', '-', $publicId));
    }

    /** Upload one file's bytes; Vercel keys it by its sha1. */
    public function upload(string $contents): string
    {
        $sha = sha1($contents);

        $this->http()->timeout(60)
            ->withHeaders(['x-vercel-digest' => $sha])
            ->withBody($contents, 'application/octet-stream')
            ->post('/v2/files')->throw();

        return $sha;
    }

    /**
     * Start a production deployment from already uploaded files.
     *
     * @param  list<array{file: string, sha: string, size: int}>  $files
     * @return array{id: string, project_id: ?string}
     */
    public function createDeployment(string $name, array $files): array
    {
        $response = $this->http()->post('/v13/deployments?skipAutoDetectionConfirmation=1', [
            'name' => $name,
            'project' => $name,
            'target' => 'production',
            'files' => $files,
        ])->throw();

        return ['id' => $response->json('id'), 'project_id' => $response->json('projectId')];
    }

    /** Venn's own checks must reach the live address, so turn off login protection. Best effort. */
    public function openAccess(string $projectName): void
    {
        $this->http()->patch('/v9/projects/'.$projectName, ['ssoProtection' => null]);
    }

    /** @return array{state: string, url: ?string, error: ?string} */
    public function status(string $deploymentId): array
    {
        $d = $this->http()->get('/v13/deployments/'.$deploymentId)->throw();

        $aliases = collect($d->json('alias') ?? []);
        $host = $aliases->first(fn ($a) => ! str_contains($a, '-git-')) ?? $aliases->first() ?? $d->json('url');

        return [
            'state' => (string) $d->json('readyState'),
            'url' => $host ? 'https://'.$host : null,
            'error' => $d->json('errorMessage') ?? $d->json('error.message'),
        ];
    }

    /** @return list<array{level: string, text: string}> */
    public function events(string $deploymentId): array
    {
        $events = $this->http()->get('/v3/deployments/'.$deploymentId.'/events', ['limit' => 300])->throw()->json() ?? [];

        return collect($events)
            ->filter(fn ($e) => in_array($e['type'] ?? '', ['stdout', 'stderr'], true) && filled($e['payload']['text'] ?? $e['text'] ?? null))
            ->map(function ($e) {
                $text = trim((string) ($e['payload']['text'] ?? $e['text']));
                $bad = preg_match('/\b(error|failed)\b/i', $text) === 1;

                return ['level' => $bad ? 'error' : (($e['type'] === 'stderr') ? 'warn' : 'info'), 'text' => $text];
            })
            ->values()->all();
    }

    private function http(): PendingRequest
    {
        return Http::baseUrl('https://api.vercel.com')
            ->withToken((string) config('services.vercel.token'))
            ->acceptJson()
            ->timeout(30)
            ->when(config('services.vercel.team_id'), fn (PendingRequest $r, string $team) => $r->withQueryParameters(['teamId' => $team]));
    }
}
