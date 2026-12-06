import { Head, Link } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Banner, bannerSecondary } from '@/components/venn/banner';
import { Icon } from '@/components/venn/icon';
import { DeployStatus, ProjectStateDot } from '@/components/venn/status';
import { VerifyBanner } from '@/components/venn/verify-banner';
import VennAppLayout from '@/layouts/venn/app-layout';
import { useUsage } from '@/lib/use-usage';
import { useCountUp } from '@/hooks/use-count-up';
import { cn } from '@/lib/utils';
import {
    ago,
    projectAddress,
    type ConsoleDeployment,
    type ConsoleIncident,
    type ConsoleProject,
    type ProjectState,
} from '@/types/console';

type View = 'grid' | 'list';

type Health = {
    days: number;
    uptime: number | null;
    deploys: number;
    failed_deploys: number;
    checks: number;
};

const STATES: ProjectState[] = [
    'healthy',
    'degraded',
    'down',
    'pending',
    'never_deployed',
    'paused',
];

/** W11 Projects + W11b empty + W11h limit + W11i verify. Real data. */
export default function Projects({
    projects,
    recentDeployments,
    openIncidents,
    health,
}: {
    projects: ConsoleProject[];
    recentDeployments: ConsoleDeployment[];
    openIncidents: ConsoleIncident[];
    health: Health;
}) {
    return (
        <VennAppLayout title="Projects">
            <Head title="Projects" />
            <VerifyBanner />
            <LimitBanner />
            {projects.length === 0 ? (
                <EmptyState />
            ) : (
                <Overview
                    items={projects}
                    deployments={recentDeployments}
                    incidents={openIncidents}
                    health={health}
                />
            )}
        </VennAppLayout>
    );
}

/** W11h: project limit of the shared Vercel account. */
function LimitBanner() {
    const { projects: p } = useUsage();

    if (p.used < p.limit) {
        return null;
    }

    return (
        <Banner
            icon="warn"
            title="Project limit reached"
            actions={
                <a href="#projects-h" className={bannerSecondary}>
                    Manage projects
                </a>
            }
        >
            You&apos;re using {p.used} of {p.limit} projects. Delete one to add
            another.
        </Banner>
    );
}

function Overview({
    items,
    deployments,
    incidents,
    health,
}: {
    items: ConsoleProject[];
    deployments: ConsoleDeployment[];
    incidents: ConsoleIncident[];
    health: Health;
}) {
    const [query, setQuery] = useState('');
    const [states, setStates] = useState<ProjectState[]>([]);
    const [view, setView] = useState<View>(() => readView());
    const searchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement).tagName;

            if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
                e.preventDefault();
                searchRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const changeView = (v: View) => {
        setView(v);

        try {
            localStorage.setItem('venn.projects-view', v);
        } catch {
            // private mode: keep the choice for this visit only
        }
    };

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();

        return items.filter(
            (p) =>
                (!q ||
                    p.name.toLowerCase().includes(q) ||
                    projectAddress(p).toLowerCase().includes(q)) &&
                (states.length === 0 || states.includes(p.state)),
        );
    }, [items, query, states]);

    return (
        <>
            <div className="flex flex-wrap items-center gap-2 lg:max-w-[738px]">
                <label className="relative min-w-0 flex-1">
                    <span className="sr-only">Search projects</span>
                    <Icon
                        name="search"
                        size={16}
                        className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted"
                    />
                    <input
                        ref={searchRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
                        placeholder="Search projects"
                        className="h-10 w-full rounded-field border border-line bg-surface pr-12 pl-11 text-body text-text-strong placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    <kbd className="pointer-events-none absolute top-1/2 right-2 flex h-6 w-[30px] -translate-y-1/2 items-center justify-center rounded-control border border-line-strong font-sans text-caption text-text-muted">
                        /
                    </kbd>
                </label>

                <DropdownMenu>
                    <DropdownMenuTrigger
                        aria-label="Filter projects"
                        className={cn(
                            'relative inline-flex size-10 items-center justify-center rounded-field border border-line bg-surface text-text-strong hover:bg-surface-muted',
                            states.length > 0 && 'border-line-strong',
                        )}
                    >
                        <Icon name="filter" size={16} />
                        {states.length > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 flex size-[18px] items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-brand-fg">
                                {states.length}
                            </span>
                        )}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-52">
                        <DropdownMenuLabel>Status</DropdownMenuLabel>
                        {STATES.map((s) => (
                            <DropdownMenuCheckboxItem
                                key={s}
                                checked={states.includes(s)}
                                onCheckedChange={() =>
                                    setStates((x) =>
                                        x.includes(s)
                                            ? x.filter((y) => y !== s)
                                            : [...x, s],
                                    )
                                }
                                onSelect={(e) => e.preventDefault()}
                            >
                                <ProjectStateDot state={s} />
                            </DropdownMenuCheckboxItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>

                <div
                    role="radiogroup"
                    aria-label="View"
                    className="flex h-10 items-center gap-0.5 rounded-field border border-line bg-surface p-1"
                >
                    {(['grid', 'list'] as View[]).map((v) => (
                        <button
                            key={v}
                            type="button"
                            role="radio"
                            aria-checked={view === v}
                            aria-label={
                                v === 'grid' ? 'Grid view' : 'List view'
                            }
                            onClick={() => changeView(v)}
                            className={cn(
                                'inline-flex h-8 w-11 items-center justify-center rounded-control text-text-strong transition-colors',
                                view === v
                                    ? 'bg-selected'
                                    : 'hover:bg-surface-muted',
                            )}
                        >
                            <Icon name={v} size={16} />
                        </button>
                    ))}
                </div>
            </div>

            <div className="mt-6 grid gap-8 xl:grid-cols-[minmax(0,423px)_1fr]">
                <div className="venn-stagger flex flex-col gap-6">
                    <HealthCard health={health} />
                    <AlertsBlock incidents={incidents} />
                    <RecentDeployments items={deployments} />
                </div>

                <section
                    aria-labelledby="projects-h"
                    className="max-xl:order-first"
                >
                    <h2 id="projects-h" className="text-title font-semibold">
                        Projects
                    </h2>
                    {shown.length === 0 ? (
                        <div className="mt-3 rounded-card border border-dashed border-line-strong p-8 text-center">
                            <p className="text-body font-semibold">
                                No projects match your filters.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setQuery('');
                                    setStates([]);
                                }}
                                className="mt-2 text-small font-semibold text-success hover:underline"
                            >
                                Clear filters
                            </button>
                        </div>
                    ) : view === 'grid' ? (
                        <ul className="venn-stagger mt-3 grid gap-4 sm:grid-cols-2 md:max-lg:grid-cols-1">
                            {shown.map((p) => (
                                <li key={p.id}>
                                    <ProjectCard project={p} />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <ProjectTable items={shown} />
                    )}
                </section>
            </div>
        </>
    );
}

function readView(): View {
    try {
        return localStorage.getItem('venn.projects-view') === 'list'
            ? 'list'
            : 'grid';
    } catch {
        return 'grid';
    }
}

/** What the card's bottom line says, from real data only. */
function projectLine(p: ConsoleProject): string {
    if (p.source === 'url') {
        return p.monitoring.paused
            ? 'Monitoring paused'
            : `Every ${p.monitoring.interval_minutes} min, ${p.last_check_at ? `checked ${ago(p.last_check_at)}` : 'no checks yet'}`;
    }

    const d = p.latest_deployment;

    return d
        ? `${d.status === 'queued' ? 'Queued' : 'Deployed'} ${d.commit_sha ?? ''} to ${d.environment === 'production' ? 'production' : 'staging'}`
        : `Not deployed yet, branch ${p.branch ?? 'main'}`;
}

function ProjectCard({ project: p }: { project: ConsoleProject }) {
    return (
        <Link
            href={`/projects/${p.id}`}
            className="surface-card venn-lift venn-press block px-4 pt-4 pb-3.5"
        >
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-field bg-chip-neutral text-caption font-semibold">
                    {p.initials}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-bold">
                        {p.name}
                    </span>
                    <span className="mt-0.5 block truncate text-caption text-text-muted">
                        {projectAddress(p)}
                    </span>
                </span>
                <ProjectStateDot state={p.state} />
            </div>
            <p className="mt-4 flex min-w-0 items-center gap-2 border-t border-line pt-3 text-caption font-medium text-text-body">
                <Icon
                    name={p.source === 'url' ? 'activity' : 'deploy'}
                    size={14}
                    className="shrink-0 text-text-muted"
                />
                <span className="truncate">{projectLine(p)}</span>
            </p>
        </Link>
    );
}

function ProjectTable({ items }: { items: ConsoleProject[] }) {
    return (
        <div className="surface-card mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-small">
                <thead className="bg-surface-subtle text-caption text-text-muted">
                    <tr>
                        <th className="px-4 py-2.5 font-semibold">Project</th>
                        <th className="px-4 py-2.5 font-semibold">Source</th>
                        <th className="px-4 py-2.5 font-semibold">Activity</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                </thead>
                <tbody className="venn-stagger">
                    {items.map((p) => (
                        <tr
                            key={p.id}
                            className="relative border-t border-line hover:bg-surface-subtle"
                        >
                            <td className="px-4 py-3">
                                <Link
                                    href={`/projects/${p.id}`}
                                    className="font-semibold after:absolute after:inset-0"
                                >
                                    {p.name}
                                </Link>
                                <span className="block text-caption text-text-muted">
                                    {projectAddress(p)}
                                </span>
                            </td>
                            <td className="px-4 py-3 text-text-body">
                                {p.source === 'url' ? 'URL monitor' : 'GitHub'}
                            </td>
                            <td className="px-4 py-3 text-caption text-text-body">
                                {projectLine(p)}
                            </td>
                            <td className="px-4 py-3">
                                <ProjectStateDot state={p.state} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function HealthCard({ health }: { health: Health }) {
    const uptime = useCountUp(health.uptime ?? 0);
    const checks = useCountUp(health.checks);
    const decimals = (String(health.uptime ?? '').split('.')[1] ?? '').length;
    const rows: [string, string][] = [
        [
            'Uptime',
            health.uptime === null
                ? 'No checks yet'
                : `${uptime.toFixed(decimals)}%`,
        ],
        ['Checks', String(Math.round(checks))],
        [
            'Deployments',
            health.deploys === 0
                ? 'None yet'
                : `${health.deploys - health.failed_deploys} / ${health.deploys} ok`,
        ],
    ];

    return (
        <section aria-labelledby="health-h">
            <h2 id="health-h" className="text-title font-semibold">
                Health
            </h2>
            <div className="surface-card mt-3 px-5 pt-4 pb-5">
                <div className="flex items-center justify-between">
                    <p className="text-[15px] font-semibold">
                        Last {health.days} days
                    </p>
                    <Link
                        href="/monitoring"
                        className="inline-flex h-7 items-center rounded-control border border-line-strong bg-surface px-3 text-caption font-semibold hover:bg-surface-muted"
                    >
                        Details
                    </Link>
                </div>
                <dl className="mt-5 flex flex-col gap-3.5 text-small">
                    {rows.map(([k, v]) => (
                        <div
                            key={k}
                            className="flex items-center justify-between"
                        >
                            <dt className="text-text-body">{k}</dt>
                            <dd className="tabular font-medium">{v}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}

function AlertsBlock({ incidents }: { incidents: ConsoleIncident[] }) {
    return (
        <section aria-labelledby="alerts-h">
            <h2 id="alerts-h" className="text-title font-semibold">
                Alerts
            </h2>
            {incidents.length === 0 ? (
                <p className="surface-card mt-3 p-4 text-small text-text-muted">
                    No open alerts.
                </p>
            ) : (
                incidents.map((a) => (
                    <div
                        key={a.id}
                        className="mt-3 flex gap-6 rounded-card border border-danger-border bg-danger-surface p-[15px]"
                    >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-field bg-danger-icon-bg text-danger">
                            <Icon name="bell" size={18} />
                        </span>
                        <div className="min-w-0">
                            <p className="text-body font-semibold">{a.title}</p>
                            <p className="mt-0.5 text-caption text-text-muted">
                                {a.project?.name}, {ago(a.started_at)}
                            </p>
                            <Link
                                href={`/alerts/${a.id}`}
                                className="mt-2.5 inline-flex h-7 items-center rounded-control bg-brand px-3 text-caption font-semibold text-brand-fg hover:opacity-90"
                            >
                                Open incident
                            </Link>
                        </div>
                    </div>
                ))
            )}
        </section>
    );
}

function RecentDeployments({ items }: { items: ConsoleDeployment[] }) {
    return (
        <section aria-labelledby="deploys-h">
            <div className="flex items-center justify-between">
                <h2 id="deploys-h" className="text-title font-semibold">
                    Recent deployments
                </h2>
                <Link
                    href="/deployments"
                    className="text-caption font-semibold text-success hover:underline"
                >
                    View all
                </Link>
            </div>
            {items.length === 0 ? (
                <p className="surface-card mt-3 p-4 text-small text-text-muted">
                    No deploys yet. Import a project from GitHub and press
                    Deploy.
                </p>
            ) : (
                <ul className="venn-stagger surface-card mt-3 overflow-hidden">
                    {items.map((d) => (
                        <li
                            key={d.id}
                            className="border-t border-line first:border-t-0"
                        >
                            <Link
                                href={`/projects/${d.project?.id}/deployments`}
                                className="flex items-center justify-between gap-3 px-5 py-[7px] hover:bg-surface-subtle"
                            >
                                <span className="min-w-0">
                                    <span className="block truncate text-small font-semibold">
                                        {d.project?.name}{' '}
                                        {d.commit_sha ?? d.branch}
                                    </span>
                                    <span className="block text-caption text-text-muted">
                                        {d.environment === 'production'
                                            ? 'Production'
                                            : 'Staging'}
                                        , {ago(d.created_at)}
                                    </span>
                                </span>
                                <DeployStatus status={d.status} />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/* ---------- W11b ---------- */

function EmptyState() {
    return (
        <div className="flex min-h-[calc(100svh-140px)] flex-col items-center justify-center text-center">
            <span className="flex size-12 items-center justify-center rounded-card bg-surface-muted text-text-strong">
                <Icon name="folderPlus" size={22} />
            </span>
            <h2 className="mt-3 text-h4 font-bold">No projects yet</h2>
            <p className="mt-3 max-w-[380px] text-body text-text-muted">
                Import a public repo from GitHub to deploy it, or watch a
                website you already run.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
                <Link
                    href="/projects/new?source=github"
                    className="inline-flex h-10 items-center rounded-control bg-brand px-4 text-body font-semibold text-brand-fg hover:opacity-90"
                >
                    Import from GitHub
                </Link>
                <Link
                    href="/projects/new?source=url"
                    className="inline-flex h-10 items-center rounded-control border border-line-strong bg-surface px-4 text-body font-semibold hover:bg-surface-muted"
                >
                    Monitor a URL
                </Link>
            </div>
        </div>
    );
}
