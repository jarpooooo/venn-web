<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\UpdateAlertRuleRequest;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;

class AlertRuleController extends ApiController
{
    public function show(): JsonResponse
    {
        return $this->ok(Mock::alertRules());
    }

    public function update(UpdateAlertRuleRequest $request): JsonResponse
    {
        // TODO(real): persist workspace alert rule.
        return $this->ok(array_merge(Mock::alertRules(), $request->validated()));
    }
}
