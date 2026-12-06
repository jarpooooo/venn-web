<?php

namespace App\Jobs;

use App\Actions\Deploy\StartDeployment;
use App\Models\Deployment;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class RunDeployment implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public function __construct(public int $deploymentId)
    {
        $this->afterCommit();
    }

    public function handle(StartDeployment $start): void
    {
        // A cancelled deploy is deleted while it waits: nothing to do.
        if ($deployment = Deployment::with('project')->find($this->deploymentId)) {
            $start($deployment);
        }
    }
}
