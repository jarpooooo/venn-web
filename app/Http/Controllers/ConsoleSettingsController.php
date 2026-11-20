<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Api\V1\MeController;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** W18 workspace settings and W23 account: real data, edits go through /api/v1. */
class ConsoleSettingsController extends Controller
{
    public function workspace(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $workspace = $user->workspaces()->withCount('projects')
            ->orderByRaw("type = 'personal' desc")->oldest('id')->first();

        return Inertia::render('console/settings-workspace', [
            'workspace' => $workspace ? [
                ...MeController::workspacePayload($workspace),
                'projects_count' => $workspace->projects_count,
            ] : null,
            'github' => ['connected' => $user->github_id !== null, 'username' => $user->github_username],
        ]);
    }

    public function account(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $workspace = $user->workspaces()->withCount('projects')->oldest('id')->first();
        $notify = $user->notificationSetting()->firstOrCreate([], ['in_app' => true, 'email' => true]);

        return Inertia::render('console/settings-account', [
            'account' => [
                ...MeController::userPayload($user),
                'password_set' => $user->password !== null,
                'github' => ['connected' => $user->github_id !== null, 'username' => $user->github_username],
            ],
            'notifications' => ['in_app' => $notify->in_app, 'email' => $notify->email],
            'workspace' => $workspace ? ['slug' => $workspace->slug, 'projects_count' => $workspace->projects_count] : null,
        ]);
    }
}
