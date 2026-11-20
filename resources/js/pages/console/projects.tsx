import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Banner, bannerSecondary } from '@/components/venn/banner';
import { VerifyBanner } from '@/components/venn/verify-banner';
import { Icon } from '@/components/venn/icon';
import { Sparkline, StatusDot } from '@/components/venn/status';
import { alerts } from '@/data/alerts';
import { recentDeployments } from '@/data/deployments';
import { health, projects } from '@/data/projects';
import type { Environment, Project, ProjectStatus } from '@/data/types';
import VennAppLayout from '@/layouts/venn/app-layout';
import { useIncident } from '@/lib/mock-incident';
import { useUsage } from '@/lib/use-usage';
import { cn } from '@/lib/utils';

type View = 'grid' | 'list';

/** W11 Projects + W11b kosong (?empty=1). */
export default function Projects() {
    const { url } = usePage();
    const empty = new URLSearchParams(url.split('?')[1] ?? '').has('empty');
    const { rolledBack } = useIncident();
    const list = empty
        ? []
        : projects.map((p) =>
              rolledBack && p.slug === 'invoice-desk'
                  ? {
                        ...p,
                        status: 'live' as const,
                        version: 'v1.8.1',
                        errorRate24h: 1.1,
                    }
                  : p,
          );

    return (
        <VennAppLayout title="Projects">
            <Head title="Projects" />
            <VerifyBanner />
            <LimitBanner />
            {list.length === 0 ? <EmptyState /> : <Overview items={list} />}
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

function Overview({ items }: { items: Project[] }) {
    const [query, setQuery] = useState('');
    const [statuses, setStatuses] = useState<ProjectStatus[]>([]);
    const [envs, setEnvs] = useState<Environment[]>([]);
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
            // abaikan
        }
    };

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();

        return items.filter(
            (p) =>
                (!q || p.name.includes(q) || p.domain.includes(q)) &&
                (statuses.length === 0 || statuses.includes(p.status)) &&
                (envs.length === 0 || envs.includes(p.environment)),
        );
    }, [items, query, statuses, envs]);

    const filterCount = statuses.length + envs.length;
    const toggle = <T,>(list: T[], v: T) =>
        list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

    return (
        <>
            {/* Toolbar */}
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
                            filterCount > 0 && 'border-line-strong',
                        )}
                    >
                        <Icon name="filter" size={16} />
                        {filterCount > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 flex size-[18px] items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-brand-fg">
                                {filterCount}
                            </span>
                        )}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                        <DropdownMenuLabel>Status</DropdownMenuLabel>
                        {(['live', 'alert'] as ProjectStatus[]).map((s) => (
                            <DropdownMenuCheckboxItem
                                key={s}
                                checked={statuses.includes(s)}
                                onCheckedChange={() =>
                                    setStatuses((x) => toggle(x, s))
                                }
                                onSelect={(e) => e.preventDefault()}
                            >
                                {s === 'live' ? 'Live' : 'Alert'}
                            </DropdownMenuCheckboxItem>
                        ))}
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>Environment</DropdownMenuLabel>
                        {(['Production', 'Staging'] as Environment[]).map(
                            (env) => (
                                <DropdownMenuCheckboxItem
                                    key={env}
                                    checked={envs.includes(env)}
                                    onCheckedChange={() =>
                                        setEnvs((x) => toggle(x, env))
                                    }
                                    onSelect={(e) => e.preventDefault()}
                                >
                                    {env}
                                </DropdownMenuCheckboxItem>
                            ),
                        )}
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

            <div className="mt-6 grid gap-9 xl:grid-cols-[minmax(0,423px)_1fr]">
                {/* Kolom kiri */}
                <div className="flex flex-col gap-6">
                    <HealthCard />
                    <AlertsBlock />
                    <RecentDeployments />
                </div>

                {/* Projects */}
                <section aria-labelledby="projects-h">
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
                                    setStatuses([]);
                                    setEnvs([]);
                                }}
                                className="mt-2 text-small font-semibold text-success hover:underline"
                            >
                                Clear filters
                            </button>
                        </div>
                    ) : view === 'grid' ? (
                        <ul className="mt-3 grid gap-4 sm:grid-cols-2 md:max-lg:grid-cols-1">
                            {shown.map((p) => (
                                <li key={p.slug}>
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

/* ---------- Kartu ---------- */

function ProjectCard({ project: p }: { project: Project }) {
    return (
        <Link
            href={`/projects/${p.slug}`}
            className="block rounded-card border border-line bg-surface px-[15px] pt-[15px] pb-3 transition-colors hover:border-line-strong"
        >
            <div className="flex items-start gap-6">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-surface-muted text-caption font-semibold">
                    {p.initials}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-bold">
                        {p.name}
                    </span>
                    <span className="mt-0.5 block truncate text-caption text-text-muted">
                        {p.domain}
                    </span>
                </span>
                <StatusDot status={p.status} className="mt-1 shrink-0" />
            </div>
            <div className="mt-4 border-t border-line pt-2.5">
                <p className="flex items-center gap-2 pl-2 text-caption font-medium">
                    <Icon name="deploy" size={13} />
                    Deployed {p.version} · {p.environment}
                </p>
                <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-caption text-text-muted">
                        Error rate {p.errorRate24h}% · 24h
                    </span>
                    <Sparkline
                        points={p.sparkline}
                        tone={p.status === 'alert' ? 'danger' : 'success'}
                    />
                </div>
            </div>
        </Link>
    );
}

function ProjectTable({ items }: { items: Project[] }) {
    return (
        <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
            <table className="w-full min-w-[560px] text-left text-small">
                <thead className="bg-surface-subtle text-caption text-text-muted">
                    <tr>
                        <th className="px-4 py-2.5 font-semibold">Project</th>
                        <th className="px-4 py-2.5 font-semibold">
                            Environment
                        </th>
                        <th className="px-4 py-2.5 font-semibold">Version</th>
                        <th className="px-4 py-2.5 font-semibold">
                            Error rate
                        </th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((p) => (
                        <tr
                            key={p.slug}
                            className="relative border-t border-line hover:bg-surface-subtle"
                        >
                            <td className="px-4 py-3">
                                <Link
                                    href={`/projects/${p.slug}`}
                                    className="font-semibold after:absolute after:inset-0"
                                >
                                    {p.name}
                                </Link>
                                <span className="block text-caption text-text-muted">
                                    {p.domain}
                                </span>
                            </td>
                            <td className="px-4 py-3 text-text-body">
                                {p.environment}
                            </td>
                            <td className="px-4 py-3 font-mono text-caption text-text-body">
                                {p.version}
                            </td>
                            <td className="px-4 py-3 text-text-body">
                                {p.errorRate24h}%
                            </td>
                            <td className="px-4 py-3">
                                <StatusDot status={p.status} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/* ---------- Kolom kiri ---------- */

function HealthCard() {
    const rows = [
        ['Uptime', health.uptime],
        ['Deployments', health.deployments],
        ['Error rate', health.errorRate],
        ['p95 latency', health.p95],
    ];

    return (
        <section aria-labelledby="health-h">
            <h2 id="health-h" className="text-title font-semibold">
                Health
            </h2>
            <div className="mt-3 rounded-card border border-line bg-surface px-[19px] pt-3.5 pb-4">
                <div className="flex items-center justify-between">
                    <p className="text-[15px] font-semibold">{health.period}</p>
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
                            <dd className="font-medium">{v}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}

function AlertsBlock() {
    const { rolledBack } = useIncident();
    const open = rolledBack ? [] : alerts.filter((a) => a.open);

    return (
        <section aria-labelledby="alerts-h">
            <h2 id="alerts-h" className="text-title font-semibold">
                Alerts
            </h2>
            {open.length === 0 ? (
                <p className="mt-3 rounded-card border border-line bg-surface p-4 text-small text-text-muted">
                    No open alerts.
                </p>
            ) : (
                open.map((a) => (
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
                                {a.project} · {a.when}
                            </p>
                            <p className="mt-1 text-caption text-text-body">
                                {a.cause}
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-3">
                                <Link
                                    href={`/alerts/${a.id}`}
                                    className="inline-flex h-7 items-center rounded-control bg-brand px-3 text-caption font-semibold text-brand-fg hover:opacity-90"
                                >
                                    Open incident
                                </Link>
                                <Link
                                    href={`/alerts/${a.id}?rollback=1`}
                                    className="inline-flex h-7 items-center rounded-control border border-line-strong bg-surface px-3 text-caption font-semibold hover:bg-surface-muted"
                                >
                                    Roll back
                                </Link>
                            </div>
                        </div>
                    </div>
                ))
            )}
        </section>
    );
}

function RecentDeployments() {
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
            <ul className="mt-3 overflow-hidden rounded-card border border-line bg-surface">
                {recentDeployments.map((d) => (
                    <li
                        key={d.id}
                        className="border-t border-line first:border-t-0"
                    >
                        <Link
                            href={`/projects/${d.project}`}
                            className="flex items-center justify-between gap-3 px-5 py-[7px] hover:bg-surface-subtle"
                        >
                            <span className="min-w-0">
                                <span className="block truncate text-small font-semibold">
                                    {d.project} {d.version}
                                </span>
                                <span className="block text-caption text-text-muted">
                                    {d.environment} · {d.when}
                                </span>
                            </span>
                            <StatusDot status={d.status} />
                        </Link>
                    </li>
                ))}
            </ul>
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
                Projects you deploy from the desktop app or import from GitHub
                show up here.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
                <Link
                    href="/projects/new?source=github"
                    className="inline-flex h-10 items-center rounded-control bg-brand px-4 text-body font-semibold text-brand-fg hover:opacity-90"
                >
                    Import from GitHub
                </Link>
                <Link
                    href="/download"
                    className="inline-flex h-10 items-center rounded-control border border-line-strong bg-surface px-4 text-body font-semibold hover:bg-surface-muted"
                >
                    Get the desktop app
                </Link>
            </div>
        </div>
    );
}
