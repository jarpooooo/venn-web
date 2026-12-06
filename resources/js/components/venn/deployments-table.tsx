import { Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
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
import { DeployStatus } from '@/components/venn/status';
import { api, isApiError } from '@/lib/api';
import {
    ago,
    type ConsoleDeployment,
    type DeploymentStatus,
} from '@/types/console';

const PAGE = 10;

const STATUS_LABEL: Record<DeploymentStatus, string> = {
    queued: 'In queue',
    building: 'Building',
    ready: 'Live',
    failed: 'Failed',
    rolled_back: 'Rolled back',
};

const envLabel = (e: string) => (e === 'production' ? 'Production' : 'Staging');

/**
 * Deployments list (W11d all projects, W13 one project). Real rows from the
 * database. Toolbar extras (Deploy button, Import) come in through `actions`.
 */
export function DeploymentsTable({
    items,
    showProject,
    actions,
}: {
    items: ConsoleDeployment[];
    showProject: boolean;
    actions?: React.ReactNode;
}) {
    const [query, setQuery] = useState('');
    const [env, setEnv] = useState<'all' | 'production' | 'staging'>('all');
    const [status, setStatus] = useState<'all' | DeploymentStatus>('all');
    const [limit, setLimit] = useState(PAGE);
    const [rollback, setRollback] = useState<ConsoleDeployment | null>(null);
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

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();

        return items.filter(
            (d) =>
                (!q ||
                    [d.branch, d.commit_sha ?? '', d.project?.name ?? '', d.id]
                        .join(' ')
                        .toLowerCase()
                        .includes(q)) &&
                (env === 'all' || d.environment === env) &&
                (status === 'all' || d.status === status),
        );
    }, [items, query, env, status]);

    // Newest deploy that went live per project = what visitors get now.
    const current = useMemo(() => {
        const ids = new Set<string>();
        const seen = new Set<string>();

        for (const d of items) {
            const key = d.project?.id ?? '';

            if (d.status === 'ready' && !seen.has(key)) {
                seen.add(key);
                ids.add(d.id);
            }
        }

        return ids;
    }, [items]);

    const cancel = (d: ConsoleDeployment) =>
        api('POST', `deployments/${d.id}/cancel`)
            .then(() => {
                toast.success('Deploy cancelled');
                router.reload();
            })
            .catch((e: unknown) =>
                toast.error(isApiError(e) ? e.message : 'Could not cancel.'),
            );

    const shown = filtered.slice(0, limit);

    return (
        <>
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
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setLimit(PAGE);
                        }}
                        onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
                        placeholder="Search deployments"
                        className="h-10 w-full rounded-field border border-line-strong bg-surface pr-12 pl-10 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    <kbd className="pointer-events-none absolute top-1/2 right-2 flex h-6 w-[26px] -translate-y-1/2 items-center justify-center rounded-[5px] bg-surface-muted font-sans text-caption text-text-muted">
                        /
                    </kbd>
                </label>
                <Filter
                    value={env}
                    onChange={(v) => setEnv(v as typeof env)}
                    options={[
                        ['all', 'All environments'],
                        ['production', 'Production'],
                        ['staging', 'Staging'],
                    ]}
                />
                <Filter
                    value={status}
                    onChange={(v) => setStatus(v as typeof status)}
                    options={[
                        ['all', 'All statuses'],
                        ...(
                            Object.keys(STATUS_LABEL) as DeploymentStatus[]
                        ).map((s) => [s, STATUS_LABEL[s]] as [string, string]),
                    ]}
                />
                {actions && <div className="lg:ml-auto">{actions}</div>}
            </div>

            {/* Phones: one card per deploy instead of a wide table. */}
            <ul className="mt-5 flex flex-col gap-3 md:hidden">
                {shown.length === 0 && (
                    <li className="rounded-card border border-line bg-surface p-6 text-center text-small text-text-muted">
                        {items.length === 0
                            ? 'No deploys yet.'
                            : 'No deployments match your filters.'}
                    </li>
                )}
                {shown.map((d) => (
                    <li
                        key={d.id}
                        className="rounded-card border border-line bg-surface p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <span className="min-w-0">
                                <span className="flex items-center gap-2">
                                    <span className="font-mono text-small font-semibold">
                                        {d.commit_sha ?? d.id}
                                    </span>
                                    {current.has(d.id) && (
                                        <span className="rounded-control bg-surface-muted px-2 py-[3px] text-caption font-semibold text-text-body">
                                            Current
                                        </span>
                                    )}
                                </span>
                                <span className="mt-0.5 block truncate text-caption text-text-muted">
                                    {showProject && d.project
                                        ? `${d.project.name} · `
                                        : ''}
                                    {envLabel(d.environment)} · {d.branch} ·{' '}
                                    {ago(d.created_at)}
                                </span>
                            </span>
                            <DeployStatus status={d.status} />
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <Link
                                href={`/projects/${d.project?.id}/logs?deployment=${d.id}`}
                                className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                            >
                                Logs
                            </Link>
                            {(d.status === 'queued' ||
                                d.status === 'building') && (
                                <button
                                    type="button"
                                    onClick={() => void cancel(d)}
                                    className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                                >
                                    Cancel deploy
                                </button>
                            )}
                            {d.status === 'ready' && !current.has(d.id) && (
                                <button
                                    type="button"
                                    onClick={() => setRollback(d)}
                                    className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                                >
                                    Roll back to this
                                </button>
                            )}
                        </div>
                    </li>
                ))}
            </ul>

            <div className="mt-5 hidden overflow-x-auto rounded-card border border-line bg-surface md:block">
                <table className="w-full min-w-[860px] text-left">
                    <thead className="bg-surface-subtle text-caption text-text-muted">
                        <tr>
                            <th className="px-[19px] py-3 font-medium">
                                Deployment
                            </th>
                            {showProject && (
                                <th className="py-3 font-medium">Project</th>
                            )}
                            <th className="py-3 font-medium">Environment</th>
                            <th className="py-3 font-medium">Status</th>
                            <th className="py-3 font-medium">Source</th>
                            <th className="py-3 font-medium">Created</th>
                            <th className="w-12 py-3">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {shown.length === 0 && (
                            <tr>
                                <td
                                    colSpan={showProject ? 7 : 6}
                                    className="px-5 py-10 text-center text-body text-text-muted"
                                >
                                    {items.length === 0
                                        ? 'No deploys yet.'
                                        : 'No deployments match your filters.'}
                                </td>
                            </tr>
                        )}
                        {shown.map((d) => (
                            <tr
                                key={d.id}
                                className="border-t border-line hover:bg-surface-subtle"
                            >
                                <td className="px-[19px] py-3">
                                    <span className="flex items-center gap-2">
                                        <span className="font-mono text-small font-semibold">
                                            {d.commit_sha ?? d.id}
                                        </span>
                                        {current.has(d.id) && (
                                            <span className="rounded-control bg-surface-muted px-2 py-[3px] text-caption font-semibold text-text-body">
                                                Current
                                            </span>
                                        )}
                                        {d.rolled_back_from && (
                                            <span className="rounded-control bg-tag-new-bg px-2 py-[3px] text-caption font-semibold text-tag-new-fg">
                                                Roll back
                                            </span>
                                        )}
                                    </span>
                                    {d.url && (
                                        <a
                                            href={d.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="block truncate text-caption text-text-muted hover:underline"
                                        >
                                            {d.url.replace(/^https?:\/\//, '')}
                                        </a>
                                    )}
                                </td>
                                {showProject && (
                                    <td className="text-body font-medium">
                                        <Link
                                            href={`/projects/${d.project?.id}`}
                                            className="hover:underline"
                                        >
                                            {d.project?.name}
                                        </Link>
                                    </td>
                                )}
                                <td className="text-small font-medium">
                                    {envLabel(d.environment)}
                                </td>
                                <td>
                                    {d.status === 'queued' && d.queue_ahead ? (
                                        <span className="inline-flex items-center gap-1.5 text-caption font-medium text-text-body">
                                            <span className="size-[7px] rounded-full bg-text-muted" />
                                            In queue · {d.queue_ahead} ahead
                                        </span>
                                    ) : (
                                        <DeployStatus status={d.status} />
                                    )}
                                </td>
                                <td>
                                    <span className="flex items-center gap-1.5 text-small font-medium">
                                        <Icon name="branch" size={14} />
                                        {d.branch}
                                    </span>
                                </td>
                                <td>
                                    <span className="block text-small font-medium">
                                        {ago(d.created_at)}
                                    </span>
                                    {d.triggered_by && (
                                        <span className="block text-caption text-text-muted">
                                            by {d.triggered_by}
                                        </span>
                                    )}
                                </td>
                                <td className="pr-3">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            aria-label={`More for ${d.commit_sha ?? d.id}`}
                                            className="inline-flex size-8 items-center justify-center rounded-control hover:bg-surface-muted"
                                        >
                                            <Icon name="dotsH" size={16} />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem asChild>
                                                <Link
                                                    href={`/projects/${d.project?.id}/logs?deployment=${d.id}`}
                                                >
                                                    View logs
                                                </Link>
                                            </DropdownMenuItem>
                                            {(d.status === 'queued' ||
                                                d.status === 'building') && (
                                                <DropdownMenuItem
                                                    onSelect={() =>
                                                        void cancel(d)
                                                    }
                                                >
                                                    Cancel deploy
                                                </DropdownMenuItem>
                                            )}
                                            {d.status === 'ready' &&
                                                !current.has(d.id) && (
                                                    <DropdownMenuItem
                                                        onSelect={() =>
                                                            setRollback(d)
                                                        }
                                                    >
                                                        Roll back to this
                                                    </DropdownMenuItem>
                                                )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-small text-text-muted">
                    Showing {shown.length} of {filtered.length} deployments
                </p>
                {filtered.length > limit && (
                    <button
                        type="button"
                        onClick={() => setLimit((l) => l + PAGE)}
                        className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                    >
                        Load more
                    </button>
                )}
            </div>

            {rollback && (
                <RollbackDialog
                    open
                    onOpenChange={(v) => !v && setRollback(null)}
                    project={rollback.project?.name ?? ''}
                    projectId={rollback.project?.id ?? ''}
                    targetId={rollback.id}
                    from="the current deploy"
                    to={rollback.commit_sha ?? rollback.id}
                    environment={envLabel(rollback.environment)}
                />
            )}
        </>
    );
}

function Filter({
    value,
    onChange,
    options,
}: {
    value: string;
    onChange: (v: string) => void;
    options: [string, string][];
}) {
    const label = options.find(([v]) => v === value)?.[1] ?? value;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-10 min-w-[150px] items-center justify-between gap-3 rounded-field border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted">
                {label}
                <Icon name="chev" size={14} />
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
