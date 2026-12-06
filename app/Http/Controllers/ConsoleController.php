<?php

namespace App\Http\Controllers;

use App\Actions\Monitoring\RunCheck;
use App\Http\Controllers\Api\V1\GithubController;
use App\Http\Controllers\Api\V1\ProjectController;
use App\Http\Resources\CheckResource;
use App\Http\Resources\DeploymentResource;
use App\Http\Resources\IncidentResource;
use App\Http\Resources\ProjectResource;
use App\Models\Check;
use App\Models\Deployment;
use App\Models\Incident;
use App\Models\Project;
use App\Models\User;
use App\Services\GitHub;
use App\Services\WorkspaceLimits;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Dashboard pages (W11–W24) with real data from the database. Edits go
 * through /api/v1; these methods only read. Every lookup is scoped to the
 * signed-in user's workspaces, so other users' ids give a 404.
 */
class ConsoleController extends Controller
{
    /** W11 / W11b */
    public function projects(Request $request): Response
    {
        $user = $request->user();
        $projects = ProjectController::listQuery($user)->get();

        return Inertia::render('console/projects', [
            'projects' => ProjectResource::collection($projects)->resolve($request),
            'recentDeployments' => DeploymentResource::collection(
                Deployment::ownedBy($user)->with('project')->latest('id')->limit(5)->get()
            )->resolve($request),
            'openIncidents' => IncidentResource::collection($this->openIncidents($user))->resolve($request),
            'health' => $this->health($user, 30),
        ]);
    }

    /** W11f / W11g */
    public function newProject(Request $request): Response
    {
        $imported = Project::ownedBy($request->user())->whereNotNull('repo_full_name')
            ->pluck('repo_full_name')->map(fn (string $r) => strtolower($r))->all();

        return Inertia::render('console/new-project', [
            'repos' => collect($request->user()->github_username
                ? GithubController::repoList(app(GitHub::class), $request->user()->github_username)
                : [])
                ->map(fn (array $r) => [...$r, 'imported' => in_array(strtolower($r['full_name']), $imported, true)])
                ->values()->all(),
            'githubConnected' => $request->user()->github_username !== null,
            'limits' => ['fast_check_projects' => WorkspaceLimits::FAST_CHECK_PROJECTS],
        ]);
    }

    /** W11d */
    public function deployments(Request $request): Response
    {
        return Inertia::render('console/deployments', [
            'deployments' => DeploymentResource::collection(
                Deployment::ownedBy($request->user())->with(['project', 'triggeredBy'])->latest('id')->limit(100)->get()
            )->resolve($request),
        ]);
    }

    /** W11c: real checks per project per day, last 30 days. */
    public function monitoring(Request $request): Response
    {
        $user = $request->user();
        $projects = ProjectController::listQuery($user)->get();
        $since = Carbon::now('UTC')->subDays(29)->startOfDay();

        // One row per project per day, counted in SQL (1-minute checks = ~43k rows a month).
        $daily = Check::ownedBy($user)->where('checked_at', '>=', $since)
            ->selectRaw('project_id, DATE(checked_at) as day, COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN ok THEN 0 ELSE 1 END) as failed')
            ->selectRaw('SUM(CASE WHEN ok AND response_ms > ? THEN 1 ELSE 0 END) as slow', [RunCheck::SLOW_MS])
            ->selectRaw('SUM(CASE WHEN ok THEN response_ms ELSE 0 END) as ok_ms')
            ->groupBy('project_id', 'day')
            ->get()
            ->groupBy('project_id');

        $rows = $projects->map(function (Project $p) use ($daily, $since, $request) {
            $mine = $daily->get($p->id, collect())->keyBy(fn ($row) => substr((string) $row->day, 0, 10));
            $days = collect(range(0, 29))->map(function (int $i) use ($mine, $since) {
                $row = $mine->get($since->copy()->addDays($i)->toDateString());

                return match (true) {
                    $row === null => 'none',
                    $row->failed > 0 => 'down',
                    $row->slow > 0 => 'degraded',
                    default => 'up',
                };
            })->all();

            $total = (int) $mine->sum('total');
            $okCount = $total - (int) $mine->sum('failed');

            return [
                'project' => (new ProjectResource($p))->resolve($request),
                'days' => $days,
                'checks' => $total,
                'uptime' => $total ? round($okCount / $total * 100, 2) : null,
                'avg_ms' => $okCount ? (int) round($mine->sum('ok_ms') / $okCount) : null,
            ];
        })->all();

        return Inertia::render('console/monitoring', [
            'rows' => $rows,
            'health' => $this->health($user, 30),
            'incidents' => IncidentResource::collection(
                Incident::ownedBy($user)->with('project')->where('started_at', '>=', $since)->latest('started_at')->limit(10)->get()
            )->resolve($request),
        ]);
    }

    /** W11e Runtimes (Node version read from package.json at deploy). */
    public function runtimes(Request $request): Response
    {
        return Inertia::render('console/runtimes', [
            'projects' => ProjectResource::collection(
                Project::ownedBy($request->user())->where('source', 'github')->orderBy('name')->get()
            )->resolve($request),
        ]);
    }

    /** W15 workspace alerts */
    public function alerts(Request $request): Response
    {
        return Inertia::render('console/alerts', [
            'incidents' => IncidentResource::collection(
                Incident::ownedBy($request->user())->with('project')->latest('started_at')->limit(50)->get()
            )->resolve($request),
            'project' => null,
        ]);
    }

    /** W16 */
    public function incident(Request $request, string $id): Response
    {
        $incident = Incident::ownedBy($request->user())->with(['project', 'deployment'])
            ->where('public_id', $id)->firstOrFail();

        return Inertia::render('console/incident', [
            'incident' => (new IncidentResource($incident))->resolve($request),
            'project' => (new ProjectResource($incident->project))->resolve($request),
            'failedChecks' => CheckResource::collection(
                $incident->project->checks()->where('ok', false)->where('checked_at', '>=', $incident->started_at->copy()->subHour())
                    ->latest('checked_at')->limit(10)->get()
            )->resolve($request),
            'linkedDeployment' => $incident->deployment ? (new DeploymentResource($incident->deployment))->resolve($request) : null,
            'rollbackTarget' => $this->rollbackTarget($incident->project, $incident->deployment),
        ]);
    }

    /** W12, W13, W14, W14b, W14c, W15 (project), W24 */
    public function project(Request $request, string $id, string $page = 'overview'): Response
    {
        $user = $request->user();
        $project = Project::ownedBy($user)->where('public_id', $id)->withCount('deployments')->with(['latestDeployment', 'liveDeployment'])->firstOrFail();
        $resource = (new ProjectResource($project))->resolve($request);

        $props = match ($page) {
            'overview' => [
                'recentChecks' => CheckResource::collection($project->checks()->latest('checked_at')->limit(48)->get())->resolve($request),
                'openIncidents' => IncidentResource::collection($project->incidents()->where('status', '!=', 'resolved')->with('project')->latest('started_at')->get())->resolve($request),
            ],
            'deployments' => [
                'deployments' => DeploymentResource::collection($project->deployments()->with(['project', 'triggeredBy'])->latest('id')->get())->resolve($request),
            ],
            'logs' => $this->logsProps($request, $project),
            'alerts' => [
                'incidents' => IncidentResource::collection($project->incidents()->with('project')->latest('started_at')->get())->resolve($request),
            ],
            default => [],
        };

        $component = match ($page) {
            'alerts' => 'console/alerts',
            'overview' => 'console/project-overview',
            default => "console/project-{$page}",
        };

        return Inertia::render($component, ['project' => $resource, ...$props]);
    }

    /** @return array<string, mixed> */
    private function logsProps(Request $request, Project $project): array
    {
        $deployments = $project->deployments()->latest('id')->limit(20)->get();
        $selected = $deployments->firstWhere('public_id', $request->query('deployment')) ?? $deployments->first();

        return [
            'deployments' => DeploymentResource::collection($deployments)->resolve($request),
            'selected' => $selected?->public_id,
            'logs' => $selected ? $selected->logs()->orderBy('logged_at')->limit(1000)->get()->map(fn ($l) => [
                'id' => $l->public_id,
                'timestamp' => $l->logged_at->toIso8601ZuluString(),
                'level' => $l->level,
                'message' => $l->message,
            ])->all() : [],
        ];
    }

    /** @return array{target: string, version: string}|null */
    private function rollbackTarget(Project $project, ?Deployment $from): ?array
    {
        $target = $project->deployments()->where('status', 'ready')
            ->when($from, fn ($q) => $q->where('id', '<', $from->id))
            ->latest('id')->first();

        return $target ? ['target' => $target->public_id, 'version' => $target->commit_sha ?? $target->public_id] : null;
    }

    /** @return Collection<int, Incident> */
    private function openIncidents(User $user)
    {
        return Incident::ownedBy($user)->with('project')->where('status', '!=', 'resolved')->latest('started_at')->get();
    }

    /**
     * Workspace summary from real checks and deploys. Null values mean "no data yet".
     *
     * @return array{days: int, uptime: float|null, deploys: int, failed_deploys: int, checks: int}
     */
    private function health(User $user, int $days): array
    {
        $since = now()->subDays($days);

        $c = Check::ownedBy($user)->where('checked_at', '>=', $since)
            ->selectRaw('COUNT(*) as total, SUM(CASE WHEN ok THEN 1 ELSE 0 END) as passed')->toBase()->first();
        $d = Deployment::ownedBy($user)->where('created_at', '>=', $since)
            ->selectRaw("COUNT(*) as total, SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed")->toBase()->first();

        $total = (int) $c->total;

        return [
            'days' => $days,
            'checks' => $total,
            'uptime' => $total ? round((int) $c->passed / $total * 100, 2) : null,
            'deploys' => (int) $d->total,
            'failed_deploys' => (int) $d->failed,
        ];
    }
}
