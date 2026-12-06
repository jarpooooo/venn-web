<?php

namespace App\Services;

use App\Models\Project;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Pool;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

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

    /** Readable Vercel project name, which also becomes the address: slicing-component-muhammad-fajar. */
    public static function preferredName(Project $project): string
    {
        $name = Str::limit(Str::slug($project->name), 50, '');
        $owner = Str::limit(Str::slug($project->workspace->slug), 40, '');

        return trim($name.'-'.$owner, '-');
    }

    /**
     * The Vercel project name to deploy into. A project keeps the name it
     * already has; old random "venn-prj-..." names are renamed once.
     * Names are unique across all of Vercel, so a taken one gets a short suffix.
     */
    public function nameFor(Project $project): string
    {
        $preferred = self::preferredName($project);

        if ($id = $project->vercel_project_id) {
            $current = $this->nameOf($id);

            if ($current !== null && ! str_starts_with($current, 'venn-prj-')) {
                return $current;
            }

            if ($current !== null) {
                $target = $this->freeName($preferred);

                return $this->rename($id, $target) ? $target : $current;
            }
        }

        return $this->freeName($preferred);
    }

    private function freeName(string $preferred): string
    {
        $candidate = $preferred;

        for ($try = 0; $try < 4; $try++) {
            if (! $this->exists($candidate)) {
                return $candidate;
            }

            $candidate = $preferred.'-'.Str::lower(Str::random(4));
        }

        return $candidate;
    }

    private function exists(string $name): bool
    {
        $r = $this->http()->get('/v9/projects/'.$name);

        return $r->ok() && filled($r->json('id'));
    }

    private function nameOf(string $projectId): ?string
    {
        $r = $this->http()->get('/v9/projects/'.$projectId);

        return $r->ok() ? $r->json('name') : null;
    }

    private function rename(string $projectId, string $name): bool
    {
        return $this->http()->patch('/v9/projects/'.$projectId, ['name' => $name])->ok();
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
     * Upload many files, 8 at a time (one by one took ~1 s per file).
     * Identical files are sent once. Returns the sha1 of each input, same order.
     *
     * @param  list<string>  $contents
     * @return list<string>
     */
    public function uploadMany(array $contents): array
    {
        $unique = [];

        foreach ($contents as $bytes) {
            $unique[sha1($bytes)] = $bytes;
        }

        $url = 'https://api.vercel.com/v2/files'.(config('services.vercel.team_id') ? '?teamId='.urlencode(config('services.vercel.team_id')) : '');

        foreach (array_chunk($unique, 8, preserve_keys: true) as $batch) {
            $responses = Http::pool(function (Pool $pool) use ($batch, $url) {
                foreach ($batch as $sha => $bytes) {
                    $pool->as((string) $sha)
                        ->withToken((string) config('services.vercel.token'))
                        ->timeout(60)
                        ->withHeaders(['x-vercel-digest' => (string) $sha])
                        ->withBody($bytes, 'application/octet-stream')
                        ->post($url);
                }
            });

            foreach ($responses as $response) {
                if ($response instanceof Throwable) {
                    throw $response;
                }

                $response->throw();
            }
        }

        return array_map('sha1', $contents);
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

    /** Attach "<project name>.vercel.app" to the project. A rename alone does not create it. Best effort. */
    public function claimAddress(string $projectName): void
    {
        $this->http()->post('/v10/projects/'.$projectName.'/domains', ['name' => $projectName.'.vercel.app']);
    }

    /** Stop a build that has not finished. Vercel answers 400 when it already ended; that is fine. */
    public function cancelDeployment(string $deploymentId): void
    {
        $this->http()->patch('/v12/deployments/'.$deploymentId.'/cancel');
    }

    /** Remove a project Venn created (its address stops working). A missing project counts as done. */
    public function deleteProject(string $projectId): bool
    {
        $r = $this->http()->delete('/v9/projects/'.$projectId);

        return $r->successful() || $r->status() === 404;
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
        $clean = $d->json('name') ? $d->json('name').'.vercel.app' : null;
        $host = $aliases->first(fn ($a) => $a === $clean)
            ?? $aliases->first(fn ($a) => ! str_contains($a, '-git-'))
            ?? $aliases->first()
            ?? $d->json('url');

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
