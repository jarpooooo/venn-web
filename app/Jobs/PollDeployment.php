<?php

namespace App\Jobs;

use App\Actions\Deploy\CheckDeployment;
use App\Models\Deployment;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class PollDeployment implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public function __construct(public int $deploymentId, public int $deadline) {}

    public function handle(CheckDeployment $check): void
    {
        if ($deployment = Deployment::find($this->deploymentId)) {
            $check($deployment, $this->deadline);
        }
    }
}
