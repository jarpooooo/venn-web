<?php

namespace App\Actions\Deploy;

use App\Exceptions\DeployFailed;
use App\Jobs\PollDeployment;
use App\Models\Deployment;
use App\Services\GitHub;
use App\Services\Vercel;
use App\Support\NodeRuntime;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Queued -> building: download the public repo, upload its files to the
 * Venn Vercel account and start the deployment. PollDeployment finishes it.
 */
class StartDeployment
{
    public const MAX_BUILD_SECONDS = 900;

    public function __construct(private GitHub $github, private Vercel $vercel) {}

    public function __invoke(Deployment $deployment): void
    {
        if ($deployment->status !== 'queued') {
            return;
        }

        $project = $deployment->project;

        try {
            if (! $this->vercel->configured()) {
                throw new DeployFailed('Deploys are not set up on this server yet.');
            }

            $deployment->update(['status' => 'building']);
            $this->log($deployment, 'info', "Fetching {$project->repo_full_name} at ".($deployment->commit_sha ?? $deployment->branch));

            [$owner, $repo] = explode('/', (string) $project->repo_full_name, 2) + [1 => ''];
            $snapshot = $this->github->snapshot($owner, $repo, $deployment->commit_sha ?? $deployment->branch);

            $shas = $this->vercel->uploadMany(array_column($snapshot['files'], 'contents'));
            $files = [];

            foreach ($snapshot['files'] as $i => $file) {
                $files[] = ['file' => $file['path'], 'sha' => $shas[$i], 'size' => strlen($file['contents'])];
            }

            $package = collect($snapshot['files'])->firstWhere('path', 'package.json');
            $project->update(['node_version' => NodeRuntime::fromPackageJson($package['contents'] ?? null)]);

            $name = $this->vercel->nameFor($project);
            $started = $this->vercel->createDeployment($name, $files);

            $deployment->update([
                'vercel_deployment_id' => $started['id'],
                'commit_sha' => substr($snapshot['sha'], 0, 7),
            ]);

            if ($started['project_id'] && $project->vercel_project_id !== $started['project_id']) {
                $project->update(['vercel_project_id' => $started['project_id']]);
            }

            $this->vercel->openAccess($name);
            $this->vercel->claimAddress($name);
            $this->log($deployment, 'info', 'Uploaded '.count($files).' files. Vercel is building.');

            PollDeployment::dispatch($deployment->id, time() + self::MAX_BUILD_SECONDS)->delay(5);
        } catch (DeployFailed $e) {
            $this->fail($deployment, $e->getMessage());
        } catch (Throwable $e) {
            Log::warning('Vercel deploy failed to start', ['deployment' => $deployment->public_id, 'error' => $e->getMessage()]);
            $this->fail($deployment, 'Vercel did not accept the deploy. Try again.');
        }
    }

    private function fail(Deployment $deployment, string $message): void
    {
        $this->log($deployment, 'error', $message);
        $deployment->update(['status' => 'failed', 'finished_at' => now()]);
    }

    private function log(Deployment $deployment, string $level, string $message): void
    {
        $deployment->logs()->create(['level' => $level, 'message' => $message, 'logged_at' => now()]);
    }
}
