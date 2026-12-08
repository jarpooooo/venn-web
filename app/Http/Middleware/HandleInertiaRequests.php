<?php

namespace App\Http\Middleware;

use App\Http\Controllers\Api\V1\MeController;
use App\Http\Resources\ProjectResource;
use App\Models\Incident;
use App\Models\Project;
use App\Models\Report;
use App\Services\WorkspaceLimits;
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
            'console' => fn () => $this->console($request),
            'admin' => fn () => $request->user()?->is_admin
                ? ['openReports' => Report::whereIn('status', ['received', 'in_review'])->count()]
                : null,
            'flash' => fn () => ['status' => $request->session()->get('status')],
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
                'is_admin' => $user->is_admin,
            ],
            'workspace' => $workspace ? MeController::workspacePayload($workspace) : null,
        ];
    }

    /**
     * Sidebar data for the dashboard: real usage against the workspace limits,
     * the project switcher and the open-alert badge. Null for guests.
     *
     * @return array<string, mixed>|null
     */
    private function console(Request $request): ?array
    {
        $user = $request->user();
        $workspace = $user?->currentWorkspace();

        if (! $workspace) {
            return null;
        }

        return [
            'usage' => app(WorkspaceLimits::class)->usage($workspace),
            'projects' => Project::ownedBy($user)->orderBy('name')->get(['public_id', 'name'])
                ->map(fn (Project $p) => ['id' => $p->public_id, 'name' => $p->name, 'initials' => ProjectResource::initials($p->name)])
                ->all(),
            'workspaces' => $user->workspaces()->oldest('id')->get()
                ->map(fn ($w) => ['id' => $w->public_id, 'name' => $w->name, 'slug' => $w->slug, 'type' => $w->type])
                ->all(),
            'openIncidents' => Incident::ownedBy($user)->where('status', '!=', 'resolved')->count(),
        ];
    }
}
