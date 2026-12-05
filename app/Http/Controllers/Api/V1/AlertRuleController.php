<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\UpdateAlertRuleRequest;
use App\Services\WorkspaceLimits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Workspace alert rule = the rule every project in the current workspace uses.
 * Stored per project (projects.alert_failed_checks, interval_minutes).
 */
class AlertRuleController extends ApiController
{
    public function show(Request $request): JsonResponse
    {
        $workspace = $this->currentWorkspace($request->user());
        $first = $workspace->projects()->oldest('id')->first();

        return $this->ok([
            'failed_checks_threshold' => $first?->alert_failed_checks ?? 3,
            'interval_minutes' => $first?->interval_minutes ?? 5,
            'projects' => $workspace->projects()->count(),
        ]);
    }

    public function update(UpdateAlertRuleRequest $request, WorkspaceLimits $limits): JsonResponse
    {
        $workspace = $this->currentWorkspace($request->user());
        $data = $request->validated();

        DB::transaction(function () use ($workspace, $data, $limits) {
            foreach ($workspace->projects()->get() as $project) {
                $project->update(['alert_failed_checks' => $data['failed_checks_threshold']]);

                if (isset($data['interval_minutes'])) {
                    $limits->changeInterval($project, (int) $data['interval_minutes']);
                }
            }
        });

        return $this->show($request);
    }
}
