import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Banner, bannerSecondary } from '@/components/venn/banner';
import { Icon } from '@/components/venn/icon';
import { VerifyBanner } from '@/components/venn/verify-banner';
import {
    DEPLOY_PAGE,
    getDeployments,
    type DeployRow,
    type DeployStatus,
} from '@/data/project-deployments';
import { projects } from '@/data/projects';
import type { Environment } from '@/data/types';
import VennAppLayout from '@/layouts/venn/app-layout';
import { useUsage } from '@/lib/use-usage';
import { cn } from '@/lib/utils';

const statusLabel: Record<DeployStatus, string> = {
    live: 'Live',
    alert: 'Alert',
    superseded: 'Superseded',
    failed: 'Failed',
    building: 'Building',
    queued: 'In queue',
};

const btn =
    'inline-flex h-10 items-center gap-6 rounded-control border border-line-strong bg-surface px-3.5 text-small font-semibold hover:bg-surface-muted';

/** W13 Deployments. */
export default function ProjectDeployments({ slug }: { slug: string }) {
    const project = projects.find((p) => p.slug === slug);
    const [rows, setRows] = useState<DeployRow[]>(() =>
        project ? getDeployments(project.slug, project.version) : [],
    );
    const [query, setQuery] = useState('');
    const [env, setEnv] = useState<'all' | Environment>('all');
    const [status, setStatus] = useState<'all' | DeployStatus>('all');
    const [limit, setLimit] = useState(DEPLOY_PAGE);
    const [queued, setQueued] = useState<string | null>(null);
    const timers = useRef<number[]>([]);
    const searchRef = useRef<HTMLInputElement>(null);
    const { deploys } = useUsage();
    const { auth } = usePage<{
        auth: {
            user: { name: string; email_verified_at: string | null } | null;
        };
    }>().props;

    useEffect(
        () => () => timers.current.forEach((t) => window.clearTimeout(t)),
        [],
    );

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

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();

        return rows.filter(
            (r) =>
                (!q ||
                    [r.version, r.message, r.branch, r.sha].some((v) =>
                        v.toLowerCase().includes(q),
                    )) &&
                (env === 'all' || r.environment === env) &&
                (status === 'all' || r.status === status),
        );
    }, [rows, query, env, status]);

    if (!project) {
        return (
            <VennAppLayout title="Project not found">
                <p className="py-20 text-center text-body text-text-muted">
                    No project called “{slug}”.{' '}
                    <Link
                        href="/projects"
                        className="font-semibold text-success"
                    >
                        Back to projects
                    </Link>
                </p>
            </VennAppLayout>
        );
    }

    const shown = filtered.slice(0, limit);

    const setStatusOf = (version: string, s: DeployStatus) =>
        setRows((r) =>
            r.map((x) => (x.version === version ? { ...x, status: s } : x)),
        );

    /**
     * Mock deploy: W13c queued (2 ahead) → building → live.
     * TODO(real): POST /api/v1/projects/{id}/deployments returns 202 queued.
     */
    const deploy = () => {
        const n = rows.filter((r) => r.message === 'Manual deploy').length + 1;
        const version = `v1.9.0-rc${n + 1}`;
        const row: DeployRow = {
            version,
            message: 'Manual deploy',
            environment: 'Staging',
            status: 'queued',
            branch: 'feature/reports',
            sha: Math.random().toString(16).slice(2, 9),
            when: 'just now',
            by: auth.user?.name ?? 'Fajar',
        };
        setRows((r) => [row, ...r]);
        setQueued(version);

        const t1 = window.setTimeout(() => {
            setQueued(null);
            setStatusOf(version, 'building');
            toast(`Deploying ${version} to Staging`);
        }, 4000);
        const t2 = window.setTimeout(() => {
            setStatusOf(version, 'live');
            toast.success(`${version} is live on Staging`);
        }, 8000);
        timers.current = [t1, t2];
    };

    const cancelQueued = () => {
        timers.current.forEach((t) => window.clearTimeout(t));
        setRows((r) => r.filter((x) => x.version !== queued));
        toast(`Cancelled ${queued}`);
        setQueued(null);
    };

    const verified = !auth.user || !!auth.user.email_verified_at;
    const deploysFull = deploys.used >= deploys.limit;
    const canDeploy = verified && !deploysFull && !queued;

    return (
        <VennAppLayout title="Deployments" project={project}>
            <Head title={`${project.name} · Deployments`} />

            <VerifyBanner />
            {verified && deploysFull && (
                <Banner icon="warn" title="Daily deploy limit reached">
                    You&apos;ve used {deploys.used} of {deploys.limit} deploys
                    today. The limit resets at 00:00 UTC. Monitoring keeps
                    running.
                </Banner>
            )}
            {queued && (
                <Banner
                    icon="clock"
                    title={`${queued} is waiting in the queue`}
                    actions={
                        <button
                            type="button"
                            onClick={cancelQueued}
                            className={bannerSecondary}
                        >
                            Cancel deploy
                        </button>
                    }
                >
                    2 deploys are ahead of it. It starts on its own, usually
                    within a minute.
                </Banner>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <label className="relative min-w-[220px] flex-1 lg:max-w-[434px]">
                    <span className="sr-only">Search deployments</span>
                    <Icon
                        name="search"
                        size={16}
                        className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted"
                    />
                    <input
                        ref={searchRef}
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setLimit(DEPLOY_PAGE);
                        }}
                        onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
                        placeholder="Search deployments"
                        className="h-10 w-full rounded-field border border-line bg-surface pr-12 pl-11 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    <kbd className="pointer-events-none absolute top-1/2 right-2 flex h-6 w-[30px] -translate-y-1/2 items-center justify-center rounded-control border border-line-strong font-sans text-caption text-text-muted">
                        /
                    </kbd>
                </label>

                <FilterMenu
                    label={env === 'all' ? 'All environments' : env}
                    value={env}
                    onChange={(v) => {
                        setEnv(v as typeof env);
                        setLimit(DEPLOY_PAGE);
                    }}
                    options={[
                        ['all', 'All environments'],
                        ['Production', 'Production'],
                        ['Staging', 'Staging'],
                    ]}
                />
                <FilterMenu
                    label={
                        status === 'all' ? 'All statuses' : statusLabel[status]
                    }
                    value={status}
                    onChange={(v) => {
                        setStatus(v as typeof status);
                        setLimit(DEPLOY_PAGE);
                    }}
                    options={[
                        ['all', 'All statuses'],
                        ...(Object.keys(statusLabel) as DeployStatus[]).map(
                            (s) => [s, statusLabel[s]] as [string, string],
                        ),
                    ]}
                />

                <button
                    type="button"
                    onClick={deploy}
                    disabled={!canDeploy}
                    title={
                        !verified
                            ? 'Verify your email to deploy'
                            : deploysFull
                              ? 'Daily deploy limit reached'
                              : undefined
                    }
                    className="ml-auto inline-flex h-10 items-center gap-2.5 rounded-control bg-brand px-4 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40 disabled:hover:opacity-40"
                >
                    <Icon name="deploy" size={14} />
                    Deploy
                </button>
            </div>

            <ul className="mt-5 flex flex-col gap-3 md:hidden">
                {shown.length === 0 && (
                    <li className="rounded-card border border-line bg-surface p-6 text-center text-small text-text-muted">
                        No deployments match your filters.
                    </li>
                )}
                {shown.map((r) => (
                    <MobileRow
                        key={r.version + r.sha}
                        row={r}
                        slug={project.slug}
                    />
                ))}
            </ul>

            <div className="mt-6 hidden overflow-x-auto rounded-card border border-line bg-surface md:block">
                <table className="w-full min-w-[860px] text-left">
                    <thead className="bg-surface-subtle text-caption font-medium text-text-muted">
                        <tr>
                            <th className="w-[32%] px-[19px] py-3 font-medium">
                                Deployment
                            </th>
                            <th className="px-3 py-3 font-medium">
                                Environment
                            </th>
                            <th className="px-3 py-3 font-medium">Status</th>
                            <th className="px-3 py-3 font-medium">Source</th>
                            <th className="px-3 py-3 font-medium">Created</th>
                            <th className="w-12 px-3 py-3">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {shown.length === 0 && (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-5 py-10 text-center text-small text-text-muted"
                                >
                                    No deployments match your filters.
                                </td>
                            </tr>
                        )}
                        {shown.map((r) => (
                            <Row
                                key={r.version + r.sha}
                                row={r}
                                slug={project.slug}
                            />
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 flex items-center justify-between">
                <p className="text-caption text-text-muted">
                    Showing {shown.length} of {filtered.length} deployments
                </p>
                {shown.length < filtered.length && (
                    <button
                        type="button"
                        onClick={() => setLimit((l) => l + DEPLOY_PAGE)}
                        className="inline-flex h-7 items-center rounded-control border border-line-strong bg-surface px-3 text-caption font-semibold hover:bg-surface-muted"
                    >
                        Load more
                    </button>
                )}
            </div>
        </VennAppLayout>
    );
}

function Row({ row: r, slug }: { row: DeployRow; slug: string }) {
    const logsHref = `/projects/${slug}/logs?deploy=${r.version}`;

    return (
        <tr className="relative border-t border-line hover:bg-surface-subtle">
            <td className="px-[19px] py-3">
                <Link
                    href={logsHref}
                    className="inline-flex items-center gap-3 text-body font-semibold after:absolute after:inset-0"
                >
                    {r.version}
                    {r.tag && (
                        <span
                            className={cn(
                                'inline-flex h-[22px] items-center rounded-control px-2.5 text-caption font-semibold',
                                r.tag === 'Current'
                                    ? 'bg-surface-muted text-text-body'
                                    : 'bg-tag-new-bg text-tag-new-fg',
                            )}
                        >
                            {r.tag}
                        </span>
                    )}
                </Link>
                <span className="mt-0.5 block text-caption text-text-muted">
                    {r.message}
                </span>
            </td>
            <td className="px-3 py-3 text-small font-medium">
                {r.environment}
            </td>
            <td className="px-3 py-3">
                <DeployState status={r.status} />
            </td>
            <td className="px-3 py-3">
                <span className="flex items-center gap-2 text-small font-medium">
                    <Icon name="branch" size={14} />
                    {r.branch}
                </span>
                <span className="mt-0.5 block font-mono text-caption text-text-muted">
                    {r.sha}
                </span>
            </td>
            <td className="px-3 py-3">
                <span className="block text-small font-medium">{r.when}</span>
                <span className="block text-caption text-text-muted">
                    by {r.by}
                </span>
            </td>
            <td className="relative z-10 px-3 py-3 text-right">
                <RowMenu row={r} slug={slug} logsHref={logsHref} />
            </td>
        </tr>
    );
}

function DeployState({ status }: { status: DeployStatus }) {
    if (status === 'superseded') {
        return <span className="text-caption text-text-muted">Superseded</span>;
    }

    return (
        <span className="inline-flex items-center gap-1.5 text-caption font-medium text-text-body">
            {status === 'queued' ? (
                <span className="size-[7px] rounded-full bg-text-muted" />
            ) : status === 'building' ? (
                <span className="size-3 animate-spin rounded-full border-2 border-text-muted border-r-transparent" />
            ) : (
                <span
                    className={cn(
                        'size-[7px] rounded-full',
                        status === 'live' ? 'bg-success' : 'bg-danger-badge',
                    )}
                />
            )}
            {statusLabel[status]}
        </span>
    );
}

function RowMenu({
    row: r,
    slug,
    logsHref,
}: {
    row: DeployRow;
    slug: string;
    logsHref: string;
}) {
    const canRollback =
        r.environment === 'Production' && r.status === 'superseded';

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label={`Actions for ${r.version}`}
                className="inline-flex size-8 items-center justify-center rounded-control text-text-strong hover:bg-surface-muted"
            >
                <Icon name="dotsH" size={16} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild>
                    <Link href={logsHref}>
                        <Icon name="terminal" size={16} />
                        View logs
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onSelect={() => {
                        void navigator.clipboard?.writeText(
                            `${slug}-${r.sha}.venn`,
                        );
                        toast.success('Deployment URL copied');
                    }}
                >
                    <Icon name="copy" size={16} />
                    Copy URL
                </DropdownMenuItem>
                {canRollback && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link
                                href={`/alerts/alert_1?rollback=1&to=${r.version}`}
                            >
                                <Icon name="rollback" size={16} />
                                Roll back to {r.version}
                            </Link>
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function FilterMenu({
    label,
    value,
    onChange,
    options,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    options: [string, string][];
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger className={btn}>
                {label}
                <Icon name="chev" size={12} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
                    {options.map(([v, l]) => (
                        <DropdownMenuRadioItem key={v} value={v}>
                            {l}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

/** Kartu deploy untuk layar sempit. */
function MobileRow({ row: r, slug }: { row: DeployRow; slug: string }) {
    const logsHref = `/projects/${slug}/logs?deploy=${r.version}`;

    return (
        <li className="relative rounded-card border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
                <Link
                    href={logsHref}
                    className="min-w-0 after:absolute after:inset-0"
                >
                    <span className="flex flex-wrap items-center gap-2 text-body font-semibold">
                        {r.version}
                        {r.tag && (
                            <span
                                className={cn(
                                    'inline-flex h-[22px] items-center rounded-control px-2 text-caption font-semibold',
                                    r.tag === 'Current'
                                        ? 'bg-surface-muted text-text-body'
                                        : 'bg-tag-new-bg text-tag-new-fg',
                                )}
                            >
                                {r.tag}
                            </span>
                        )}
                    </span>
                    <span className="mt-0.5 block text-caption text-text-muted">
                        {r.message}
                    </span>
                </Link>
                <span className="relative z-10 -mt-1 -mr-1">
                    <RowMenu row={r} slug={slug} logsHref={logsHref} />
                </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption text-text-body">
                <DeployState status={r.status} />
                <span>{r.environment}</span>
                <span className="flex items-center gap-1.5">
                    <Icon name="branch" size={12} />
                    {r.branch}
                    <span className="font-mono text-text-muted">{r.sha}</span>
                </span>
                <span className="text-text-muted">
                    {r.when} · {r.by}
                </span>
            </div>
        </li>
    );
}
