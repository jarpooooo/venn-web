<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\UpdateNotificationSettingsRequest;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;

class NotificationSettingsController extends ApiController
{
    public function show(): JsonResponse
    {
        return $this->ok(Mock::notificationSettings());
    }

    public function update(UpdateNotificationSettingsRequest $request): JsonResponse
    {
        // TODO(real): persist user notification prefs.
        return $this->ok(array_merge(Mock::notificationSettings(), $request->validated()));
    }
}
