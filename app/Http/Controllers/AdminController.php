<?php

namespace App\Http\Controllers;

use App\Http\Requests\Admin\ReviewReportRequest;
use App\Http\Requests\Api\V1\StoreReportRequest;
use App\Http\Resources\ProjectResource;
use App\Mail\ProjectTakenDownMail;
use App\Models\Project;
use App\Models\Report;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Venn admin panel: look at users, what they imported, and review public
 * abuse reports (W25). Every route sits behind the `admin` middleware.
 */
class AdminController extends Controller
{
    private const PER_PAGE = 10;

    public function users(Request $request): Response
    {
        $filter = (string) $request->query('filter', 'all');
        $q = trim((string) $request->query('q', ''));

        $users = User::query()->withCount('projects')
            ->when($q !== '', fn (Builder $b) => $b->where(fn (Builder $w) => $w
                ->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%")))
            ->when($filter === 'verified', fn (Builder $b) => $b->whereNotNull('email_verified_at'))
            ->when($filter === 'unverified', fn (Builder $b) => $b->whereNull('email_verified_at'))
            ->when($filter === 'github', fn (Builder $b) => $b->whereNotNull('github_id'))
            ->when($filter === 'email', fn (Builder $b) => $b->whereNull('github_id'))
            ->orderBy('id', $request->query('sort') === 'oldest' ? 'asc' : 'desc')
            ->paginate(self::PER_PAGE)->withQueryString();

        $lastActive = $this->lastActive($users->getCollection()->pluck('id')->all());

        return Inertia::render('admin/users', [
            'users' => $this->page($users, fn (User $u) => $this->userRow($u, $lastActive[$u->id] ?? null)),
            'totals' => [
                'all' => User::count(),
                'verified' => User::whereNotNull('email_verified_at')->count(),
            ],
            'filters' => ['q' => $q, 'filter' => $filter, 'sort' => $request->query('sort', 'newest')],
        ]);
    }

    public function user(Request $request, string $id): Response
    {
        $user = User::withCount('projects')->where('public_id', $id)->firstOrFail();
        $projects = Project::query()->whereHas('workspace', fn (Builder $w) => $w->where('owner_id', $user->id))
            ->withCount('deployments')->with('workspace')->latest('id')->get();

        return Inertia::render('admin/user', [
            'user' => [
                ...$this->userRow($user, $this->lastActive([$user->id])[$user->id] ?? null),
                'github_username' => $user->github_username,
                'workspace' => $user->workspaces()->value('type') ?? 'personal',
            ],
            'projects' => $projects->map(fn (Project $p) => $this->projectRow($p, $request))->all(),
        ]);
    }

    public function imports(Request $request): Response
    {
        $source = (string) $request->query('source', 'all');
        $status = (string) $request->query('status', 'any');
        $q = trim((string) $request->query('q', ''));

        $projects = Project::query()->with('workspace.owner')->withCount('deployments')
            ->when($q !== '', fn (Builder $b) => $b->where(fn (Builder $w) => $w
                ->where('name', 'like', "%{$q}%")->orWhere('url', 'like', "%{$q}%")->orWhere('repo_full_name', 'like', "%{$q}%")
                ->orWhereHas('workspace.owner', fn (Builder $o) => $o->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%"))))
            ->when(in_array($source, ['github', 'url'], true), fn (Builder $b) => $b->where('source', $source))
            ->when($status === 'suspended', fn (Builder $b) => $b->whereNotNull('suspended_at'))
            ->when(in_array($status, ['healthy', 'degraded', 'down', 'building'], true), fn (Builder $b) => $b->where('status', $status)->whereNull('suspended_at'))
            ->latest('id')->paginate(self::PER_PAGE)->withQueryString();

        return Inertia::render('admin/imports', [
            'projects' => $this->page($projects, fn (Project $p) => [
                ...$this->projectRow($p, $request),
                'owner' => $this->ownerOf($p),
            ]),
            'totals' => [
                'all' => Project::count(),
                'github' => Project::where('source', 'github')->count(),
                'url' => Project::where('source', 'url')->count(),
            ],
            'filters' => ['q' => $q, 'source' => $source, 'status' => $status],
        ]);
    }

    public function reports(Request $request): Response
    {
        $status = (string) $request->query('status', 'all');
        $reason = (string) $request->query('reason', 'any');
        $q = trim((string) $request->query('q', ''));

        $reports = Report::query()->with('project')
            ->when($q !== '', fn (Builder $b) => $b->where(fn (Builder $w) => $w
                ->where('public_id', 'like', "%{$q}%")->orWhere('url', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%")
                ->orWhereHas('project', fn (Builder $p) => $p->where('name', 'like', "%{$q}%"))))
            ->when(in_array($status, Report::STATUSES, true), fn (Builder $b) => $b->where('status', $status))
            ->when(array_key_exists($reason, StoreReportRequest::REASONS), fn (Builder $b) => $b->where('reason', $reason))
            ->latest('id')->paginate(self::PER_PAGE)->withQueryString();

        $counts = Report::query()->select('status', DB::raw('COUNT(*) as n'))->groupBy('status')->pluck('n', 'status');

        return Inertia::render('admin/reports', [
            'reports' => $this->page($reports, fn (Report $r) => $this->reportRow($r)),
            'counts' => [
                'all' => (int) $counts->sum(),
                ...collect(Report::STATUSES)->mapWithKeys(fn (string $s) => [$s => (int) ($counts[$s] ?? 0)])->all(),
            ],
            'reasons' => StoreReportRequest::REASONS,
            'filters' => ['q' => $q, 'status' => $status, 'reason' => $reason],
        ]);
    }

    public function report(Request $request, string $id): Response
    {
        $report = Report::with('project.workspace.owner')->where('public_id', $id)->firstOrFail();
        $project = $report->project;

        return Inertia::render('admin/report', [
            'report' => $this->reportRow($report) + [
                'details' => $report->details,
                'review_note' => $report->review_note,
                'reviewed_at' => $report->reviewed_at?->toIso8601ZuluString(),
            ],
            'project' => $project ? [
                ...$this->projectRow($project->loadCount('deployments'), $request),
                'owner' => $this->ownerOf($project),
            ] : null,
            'others' => Report::where('project_id', $report->project_id)->whereNotNull('project_id')
                ->where('id', '!=', $report->id)->latest('id')->limit(5)->get()
                ->map(fn (Report $r) => $this->reportRow($r))->all(),
        ]);
    }

    public function markInReview(ReviewReportRequest $request, string $id): RedirectResponse
    {
        $report = Report::where('public_id', $id)->firstOrFail();
        $this->decide($report, 'in_review', $request->validated('note'));

        return back()->with('status', 'Marked in review.');
    }

    public function dismiss(ReviewReportRequest $request, string $id): RedirectResponse
    {
        $report = Report::where('public_id', $id)->firstOrFail();
        $this->decide($report, 'dismissed', $request->validated('note'));

        return back()->with('status', 'Report dismissed.');
    }

    /** Suspend the project: checks and deploys stop, the owner sees a notice. */
    public function takeDown(ReviewReportRequest $request, string $id): RedirectResponse
    {
        $report = Report::with('project.workspace.owner')->where('public_id', $id)->firstOrFail();
        $project = $report->project;

        if (! $project) {
            return back()->withErrors(['report' => 'This report is not linked to a Venn project, so there is nothing to take down.']);
        }

        DB::transaction(function () use ($report, $project, $request) {
            $project->forceFill([
                'suspended_at' => $project->suspended_at ?? now(),
                'monitoring_paused_at' => $project->monitoring_paused_at ?? now(),
            ])->save();

            // Every open report about the same project is settled by the same decision.
            Report::where('project_id', $project->id)->whereIn('status', ['received', 'in_review'])
                ->where('id', '!=', $report->id)->update(['status' => 'taken_down', 'reviewed_at' => now()]);

            $this->decide($report, 'taken_down', $request->validated('note'));
        });

        $notice = 'Project suspended.';

        if ($request->boolean('email_owner') && $owner = $project->workspace?->owner) {
            try {
                Mail::to($owner->email)->send(new ProjectTakenDownMail($project, $report));
                $notice = 'Project suspended. The owner was emailed.';
            } catch (Throwable $e) {
                Log::error('Takedown mail failed', ['report' => $report->public_id, 'error' => $e->getMessage()]);
                $notice = 'Project suspended, but the email to the owner failed.';
            }
        }

        return back()->with('status', $notice);
    }

    public function restore(ReviewReportRequest $request, string $id): RedirectResponse
    {
        $report = Report::with('project')->where('public_id', $id)->firstOrFail();

        if ($report->project) {
            $report->project->forceFill(['suspended_at' => null, 'monitoring_paused_at' => null])->save();
        }

        $this->decide($report, 'in_review', $request->validated('note'));

        return back()->with('status', 'Project restored.');
    }

    private function decide(Report $report, string $status, ?string $note): void
    {
        $report->forceFill([
            'status' => $status,
            'review_note' => $note ?? $report->review_note,
            'reviewed_at' => now(),
        ])->save();
    }

    /** @return array<string, mixed> */
    private function userRow(User $u, ?string $lastActive): array
    {
        return [
            'id' => $u->public_id,
            'name' => $u->name,
            'email' => $u->email,
            'initials' => ProjectResource::initials($u->name),
            'sign_in' => $u->github_id ? 'GitHub' : 'Email',
            'verified' => $u->email_verified_at !== null,
            'is_admin' => $u->is_admin,
            'projects_count' => (int) $u->projects_count,
            'joined_at' => $u->created_at?->toIso8601ZuluString(),
            'last_active_at' => $lastActive,
        ];
    }

    /** @return array<string, mixed> */
    private function projectRow(Project $p, Request $request): array
    {
        return [
            'id' => $p->public_id,
            'name' => $p->name,
            'source' => $p->source,
            'address' => $p->source === 'github' ? $p->repo_full_name : $p->url,
            'live_url' => (new ProjectResource($p))->resolve($request)['live_url'],
            'state' => $p->suspended_at ? 'suspended' : $p->status,
            'created_at' => $p->created_at?->toIso8601ZuluString(),
        ];
    }

    /** @return array{id: string, name: string, initials: string, email: string, workspace: string}|null */
    private function ownerOf(Project $p): ?array
    {
        $owner = $p->workspace?->owner;

        return $owner ? [
            'id' => $owner->public_id,
            'name' => $owner->name,
            'initials' => ProjectResource::initials($owner->name),
            'email' => $owner->email,
            'workspace' => $p->workspace->type,
        ] : null;
    }

    /** @return array<string, mixed> */
    private function reportRow(Report $r): array
    {
        return [
            'id' => $r->public_id,
            'url' => $r->url,
            'reason' => $r->reason,
            'reason_label' => StoreReportRequest::REASONS[$r->reason] ?? $r->reason,
            'status' => $r->status,
            'reporter' => $r->email,
            'project' => $r->project ? ['id' => $r->project->public_id, 'name' => $r->project->name] : null,
            'created_at' => $r->created_at?->toIso8601ZuluString(),
        ];
    }

    /** Laravel's session table keeps the last request time per signed-in user. @param list<int> $ids @return array<int, string> */
    private function lastActive(array $ids): array
    {
        if ($ids === [] || ! Schema::hasTable('sessions')) {
            return [];
        }

        return DB::table('sessions')->whereIn('user_id', $ids)->groupBy('user_id')
            ->selectRaw('user_id, MAX(last_activity) as at')->pluck('at', 'user_id')
            ->map(fn ($at) => Carbon::createFromTimestampUTC((int) $at)->toIso8601ZuluString())->all();
    }

    /**
     * @template T
     *
     * @param  LengthAwarePaginator<int, T>  $page
     * @return array{data: list<array<string, mixed>>, meta: array<string, int>}
     */
    private function page(LengthAwarePaginator $page, callable $row): array
    {
        return [
            'data' => $page->getCollection()->map($row)->values()->all(),
            'meta' => [
                'page' => $page->currentPage(), 'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(), 'total' => $page->total(),
                'from' => $page->firstItem() ?? 0, 'to' => $page->lastItem() ?? 0,
            ],
        ];
    }
}
