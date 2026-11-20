<?php

namespace App\Http\Middleware;

use App\Http\Controllers\Api\V1\MeController;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => fn () => $this->auth($request),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * Signed-in user and their current workspace for the sidebar and top bar.
     * Only the fields the UI needs: no internal ids, hashes or 2FA data.
     *
     * @return array{user: array<string, mixed>|null, workspace: array<string, mixed>|null}
     */
    private function auth(Request $request): array
    {
        $user = $request->user();

        if (! $user) {
            return ['user' => null, 'workspace' => null];
        }

        $workspace = $user->currentWorkspace();

        return [
            'user' => [
                ...MeController::userPayload($user),
                'avatar' => null,
            ],
            'workspace' => $workspace ? MeController::workspacePayload($workspace) : null,
        ];
    }
}
