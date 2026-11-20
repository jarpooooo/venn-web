<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\UpdateNotificationSettingsRequest;
use App\Models\NotificationSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Real: in-app + email alert switches (W23 Notifications). */
class NotificationSettingsController extends ApiController
{
    public function show(Request $request): JsonResponse
    {
        return $this->ok($this->payload($this->settings($request)));
    }

    public function update(UpdateNotificationSettingsRequest $request): JsonResponse
    {
        $settings = $this->settings($request);
        $settings->update($request->validated());

        return $this->ok($this->payload($settings));
    }

    private function settings(Request $request): NotificationSetting
    {
        return $request->user()->notificationSetting()->firstOrCreate([], ['in_app' => true, 'email' => true]);
    }

    /** @return array{in_app: bool, email: bool} */
    private function payload(NotificationSetting $s): array
    {
        return ['in_app' => $s->in_app, 'email' => $s->email];
    }
}
