import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Icon } from '@/components/venn/icon';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';
import type { ConsoleDeployment, ConsoleProject } from '@/types/console';

type LogLine = {
    id: string;
    timestamp: string;
    level: 'info' | 'warn' | 'error';
    message: string;
};

const LEVELS = ['all', 'info', 'warn', 'error'] as const;

const levelClass: Record<LogLine['level'], string> = {
    info: 'text-text-muted',
    warn: 'text-log-warn',
    error: 'text-danger',
};

/** W14 Logs: build logs of one deployment, from the database. */
export default function ProjectLogs({
    project,
    deployments,
    selected,
    logs,
}: {
    project: ConsoleProject;
    deployments: ConsoleDeployment[];
    selected: string | null;
    logs: LogLine[];
}) {
    const [level, setLevel] = useState<(typeof LEVELS)[number]>('all');
    const [query, setQuery] = useState('');

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();

        return logs.filter(
            (l) =>
                (level === 'all' || l.level === level) &&
                (!q || l.message.toLowerCase().includes(q)),
        );
    }, [logs, level, query]);

    return (
        <VennAppLayout title="Logs" project={project}>
            <Head title={`${project.name} · Logs`} />

            {deployments.length === 0 ? (
                <div className="rounded-card border border-line bg-surface p-8 text-center">
                    <p className="text-body font-semibold">No logs yet</p>
                    <p className="mx-auto mt-1 max-w-[420px] text-small text-text-muted">
                        {project.source === 'url'
                            ? `${project.name} is a URL monitor. Venn keeps its check results on the overview.`
                            : 'Build logs show up here once a deploy runs.'}
                    </p>
                </div>
            ) : (
                <>
                    <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-small font-medium">
                            Deployment
                            <select
                                value={selected ?? ''}
                                onChange={(e) =>
                                    router.get(
                                        `/projects/${project.id}/logs`,
                                        { deployment: e.target.value },
                                        { preserveState: true },
                                    )
                                }
                                className="h-10 rounded-field border border-line-strong bg-surface px-2.5 text-small"
                            >
                                {deployments.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.commit_sha ?? d.id} · {d.status} ·{' '}
                                        {new Date(
                                            d.created_at,
                                        ).toLocaleString()}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div
                            role="radiogroup"
                            aria-label="Level"
                            className="flex h-10 items-center gap-0.5 rounded-field border border-line-strong bg-surface p-0.5"
                        >
                            {LEVELS.map((l) => (
                                <button
                                    key={l}
                                    type="button"
                                    role="radio"
                                    aria-checked={level === l}
                                    onClick={() => setLevel(l)}
                                    className={cn(
                                        'h-[34px] rounded-control px-3 text-small capitalize',
                                        level === l
                                            ? 'bg-surface-muted font-semibold'
                                            : 'font-medium text-text-body hover:bg-surface-subtle',
                                    )}
                                >
                                    {l}
                                </button>
                            ))}
                        </div>
                        <label className="relative min-w-[200px] flex-1">
                            <span className="sr-only">Search logs</span>
                            <Icon
                                name="search"
                                size={16}
                                className="absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted"
                            />
                            <input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search logs"
                                className="h-10 w-full rounded-field border border-line-strong bg-surface pr-3 pl-10 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                            />
                        </label>
                    </div>

                    <div className="mt-5 overflow-x-auto rounded-card border border-line bg-surface font-mono text-small">
                        {shown.length === 0 ? (
                            <p className="p-6 text-center font-sans text-text-muted">
                                {logs.length === 0
                                    ? 'This deploy has no log lines yet. Deploys to Vercel are not switched on, so queued deploys stay empty.'
                                    : 'No log lines match.'}
                            </p>
                        ) : (
                            <ol>
                                {shown.map((l) => (
                                    <li
                                        key={l.id}
                                        className="flex gap-4 border-t border-line px-4 py-1.5 first:border-t-0"
                                    >
                                        <span className="shrink-0 text-text-muted">
                                            {new Date(
                                                l.timestamp,
                                            ).toLocaleTimeString()}
                                        </span>
                                        <span
                                            className={cn(
                                                'w-12 shrink-0 uppercase',
                                                levelClass[l.level],
                                            )}
                                        >
                                            {l.level}
                                        </span>
                                        <span className="break-all whitespace-pre-wrap">
                                            {l.message}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </div>
                </>
            )}
        </VennAppLayout>
    );
}
