import { Head, Link } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Icon } from '@/components/venn/icon';
import { RollbackDialog } from '@/components/venn/rollback-dialog';
import {
    allDeployments,
    deploymentTotals,
    type WorkspaceDeployment,
} from '@/data/workspace';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';

const PAGE = 7;

/** W11d Deployments, all projects. Mock data. TODO(real): GET /api/v1/deployments. */
export default function Deployments() {
    const [query, setQuery] = useState('');
    const [project, setProject] = useState('All projects');
    const [env, setEnv] = useState('All environments');
    const [status, setStatus] = useState('All statuses');
    const [rollback, setRollback] = useState<WorkspaceDeployment | null>(null);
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

    const projects = useMemo(
        () => [...new Set(allDeployments.map((d) => d.project))],
        [],
    );

    const shown = allDeployments.filter((d) => {
        const q = query.trim().toLowerCase();

        return (
            (!q ||
                [d.version, d.message, d.project, d.branch, d.commit].some(
                    (v) => v.toLowerCase().includes(q),
                )) &&
            (project === 'All projects' || d.project === project) &&
            (env === 'All environments' || d.environment === env) &&
            (status === 'All statuses' || statusLabel(d) === status)
        );
    });

    const lastStable = allDeployments.find(
        (d) => d.project === rollback?.project && d.tag === 'Last stable',
    );

    return (
        <VennAppLayout title="Deployments">
            <Head title="Deployments" />

            <div className="flex flex-wrap items-center gap-3">
                <label className="relative w-full sm:w-[380px]">
                    <span className="sr-only">Search deployments</span>
                    <Icon
                        name="search"
                        size={16}
                        className="absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted"
                    />
                    <input
                        ref={searchRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
                        placeholder="Search deployments"
                        className="h-10 w-full rounded-field border border-line-strong bg-surface pr-12 pl-10 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    <kbd className="pointer-events-none absolute top-1/2 right-2 flex h-6 w-[26px] -translate-y-1/2 items-center justify-center rounded-[5px] bg-surface-muted font-sans text-caption text-text-muted">
                        /
                    </kbd>
                </label>
                <Filter
                    value={project}
                    onChange={setProject}
                    options={['All projects', ...projects]}
                />
                <Filter
                    value={env}
                    onChange={setEnv}
                    options={[
                        'All environments',
                        'Production',
                        'Staging',
                        'Preview',
                    ]}
                />
                <Filter
                    value={status}
                    onChange={setStatus}
                    options={[
                        'All statuses',
                        'Live',
                        'Alert',
                        'Failed',
                        'Superseded',
                    ]}
                />
                <Link
                    href="/projects/new?source=github"
                    className="inline-flex h-10 items-center gap-2 rounded-control bg-brand px-3.5 text-small font-semibold text-brand-fg hover:opacity-90 lg:ml-auto"
                >
                    <Icon name="github" size={18} />
                    Import from GitHub
                </Link>
            </div>

            <div className="mt-5 overflow-x-auto rounded-card border border-line bg-surface">
                <table className="w-full min-w-[960px] text-left">
                    <thead className="bg-surface-subtle text-caption text-text-muted">
                        <tr>
                            <th className="px-[19px] py-3 font-medium">
                                Deployment
                            </th>
                            <th className="py-3 font-medium">Project</th>
                            <th className="py-3 font-medium">Environment</th>
                            <th className="py-3 font-medium">Status</th>
                            <th className="py-3 font-medium">Source</th>
                            <th className="py-3 font-medium">Created</th>
                            <th className="py-3" />
                        </tr>
                    </thead>
                    <tbody>
                        {shown.length === 0 && (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="px-5 py-10 text-center text-body text-text-muted"
                                >
                                    No deployments match your filters.
                                </td>
                            </tr>
                        )}
                        {shown.slice(0, PAGE).map((d) => (
                            <tr
                                key={d.id}
                                className="border-t border-line hover:bg-surface-subtle"
                            >
                                <td className="px-[19px] py-3">
                                    <span className="flex items-center gap-2">
                                        <Link
                                            href={`/projects/${d.project}/deployments`}
                                            className="text-body font-semibold hover:underline"
                                        >
                                            {d.version}
                                        </Link>
                                        {d.tag && (
                                            <span
                                                className={cn(
                                                    'rounded-control px-2 py-[3px] text-caption font-semibold',
                                                    d.tag === 'Current'
                                                        ? 'bg-surface-muted text-text-body'
                                                        : 'bg-tag-new-bg text-tag-new-fg',
                                                )}
                                            >
                                                {d.tag}
                                            </span>
                                        )}
                                    </span>
                                    <span className="block text-caption text-text-muted">
                                        {d.message}
                                    </span>
                                </td>
                                <td className="text-body font-medium">
                                    <Link
                                        href={`/projects/${d.project}`}
                                        className="hover:underline"
                                    >
                                        {d.project}
                                    </Link>
                                </td>
                                <td className="text-small font-medium">
                                    {d.environment}
                                </td>
                                <td>
                                    <DeployStatus d={d} />
                                </td>
                                <td>
                                    <span className="flex items-center gap-1.5 text-small font-medium">
                                        <Icon name="branch" size={14} />
                                        {d.branch}
                                    </span>
                                    <span className="block font-mono text-caption text-text-muted">
                                        {d.commit}
                                    </span>
                                </td>
                                <td>
                                    <span className="block text-small font-medium">
                                        {d.when}
                                    </span>
                                    <span className="block text-caption text-text-muted">
                                        by {d.by}
                                    </span>
                                </td>
                                <td className="pr-3">
                                    <div className="flex items-center justify-end gap-2">
                                        {d.status === 'alert' &&
                                            d.tag === 'Current' && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setRollback(d)
                                                    }
                                                    className="inline-flex h-[30px] items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                                                >
                                                    Roll back
                                                </button>
                                            )}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger
                                                aria-label={`More for ${d.version}`}
                                                className="inline-flex size-8 items-center justify-center rounded-control hover:bg-surface-muted"
                                            >
                                                <Icon name="dotsH" size={16} />
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem asChild>
                                                    <Link
                                                        href={`/projects/${d.project}/logs`}
                                                    >
                                                        View logs
                                                    </Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onSelect={() =>
                                                        navigator.clipboard?.writeText(
                                                            d.commit,
                                                        )
                                                    }
                                                >
                                                    Copy commit
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-small text-text-muted">
                    Showing {Math.min(PAGE, shown.length)} of{' '}
                    {deploymentTotals.total} deployments across{' '}
                    {deploymentTotals.projects} projects
                </p>
                {/* TODO(real): paginate /api/v1/deployments */}
                <button
                    type="button"
                    className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                >
                    Load more
                </button>
            </div>

            {rollback && lastStable && (
                <RollbackDialog
                    open
                    onOpenChange={(v) => !v && setRollback(null)}
                    project={rollback.project}
                    from={rollback.version}
                    to={lastStable.version}
                />
            )}
        </VennAppLayout>
    );
}

function statusLabel(d: WorkspaceDeployment) {
    return {
        live: 'Live',
        alert: 'Alert',
        failed: 'Failed',
        superseded: 'Superseded',
    }[d.status];
}

function DeployStatus({ d }: { d: WorkspaceDeployment }) {
    if (d.status === 'superseded') {
        return <span className="text-small text-text-muted">Superseded</span>;
    }

    return (
        <span className="inline-flex items-center gap-1.5 text-small font-medium text-text-body">
            <span
                className={cn(
                    'size-2 rounded-full',
                    d.status === 'live' ? 'bg-success' : 'bg-danger',
                )}
            />
            {statusLabel(d)}
        </span>
    );
}

function Filter({
    value,
    onChange,
    options,
}: {
    value: string;
    onChange: (v: string) => void;
    options: string[];
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-10 min-w-[150px] items-center justify-between gap-3 rounded-field border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted">
                {value}
                <Icon name="chev" size={14} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
                    {options.map((o) => (
                        <DropdownMenuRadioItem key={o} value={o}>
                            {o}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
