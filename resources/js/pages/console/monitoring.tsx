import { Head, Link } from '@inertiajs/react';
import { ProjectStateDot } from '@/components/venn/status';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';
import {
    ago,
    projectAddress,
    type ConsoleIncident,
    type ConsoleProject,
} from '@/types/console';

type DayState = 'up' | 'degraded' | 'down' | 'none';

type Row = {
    project: ConsoleProject;
    days: DayState[];
    checks: number;
    uptime: number | null;
    avg_ms: number | null;
};

const bar: Record<DayState, string> = {
    up: 'h-6 bg-uptime-up',
    degraded: 'h-3.5 bg-uptime-degraded',
    down: 'h-6 bg-danger',
    none: 'h-6 bg-surface-muted',
};

const dayLabel: Record<DayState, string> = {
    up: 'Up',
    degraded: 'Slow',
    down: 'Down',
    none: 'No data',
};

/** W11c Monitoring, all projects. Real checks of the last 30 days. */
export default function Monitoring({
    rows,
    health,
    incidents,
}: {
    rows: Row[];
    health: { uptime: number | null; checks: number };
    incidents: ConsoleIncident[];
}) {
    return (
        <VennAppLayout title="Monitoring">
            <Head title="Monitoring" />

            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15px] font-semibold">Uptime by project</h2>
                <p className="text-small text-text-muted">
                    {health.uptime === null
                        ? 'No checks in the last 30 days'
                        : `Workspace ${health.uptime}% · ${health.checks} checks in 30 days`}
                </p>
            </div>

            {rows.length === 0 ? (
                <div className="mt-3 rounded-card border border-dashed border-line-strong p-8 text-center">
                    <p className="text-body font-semibold">
                        Nothing to monitor yet.
                    </p>
                    <Link
                        href="/projects/new?source=url"
                        className="mt-2 inline-block text-small font-semibold text-success hover:underline"
                    >
                        Monitor a URL
                    </Link>
                </div>
            ) : (
                <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
                    <table className="w-full text-left md:min-w-[900px]">
                        <thead className="bg-surface-subtle text-caption text-text-muted">
                            <tr>
                                <th className="px-[19px] py-3 font-medium md:w-[230px]">
                                    Project
                                </th>
                                <th className="hidden py-3 font-medium md:table-cell">
                                    Last 30 days
                                </th>
                                <th className="py-3 font-medium md:w-[130px]">
                                    Uptime
                                </th>
                                <th className="hidden w-[110px] py-3 font-medium md:table-cell">
                                    Avg response
                                </th>
                                <th className="py-3 pr-4 font-medium md:w-[160px] md:pr-0">
                                    Status
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr
                                    key={r.project.id}
                                    className="relative border-t border-line hover:bg-surface-subtle"
                                >
                                    <td className="px-[19px] py-3">
                                        <Link
                                            href={`/projects/${r.project.id}`}
                                            className="block text-body font-semibold after:absolute after:inset-0"
                                        >
                                            {r.project.name}
                                        </Link>
                                        <span className="block truncate text-caption text-text-muted">
                                            {projectAddress(r.project) ||
                                                'Not deployed yet'}
                                        </span>
                                    </td>
                                    <td className="hidden pr-6 md:table-cell">
                                        <div className="flex h-6 items-end gap-[3px]">
                                            {r.days.map((d, i) => (
                                                <span
                                                    key={i}
                                                    title={`${29 - i === 0 ? 'Today' : `${29 - i} days ago`}: ${dayLabel[d]}`}
                                                    className={cn(
                                                        'w-2 rounded-[2px]',
                                                        bar[d],
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    </td>
                                    <td className="text-body font-medium">
                                        {r.uptime === null ? (
                                            <>
                                                —
                                                <span className="block text-caption font-normal text-text-muted">
                                                    Not enough data
                                                </span>
                                            </>
                                        ) : (
                                            `${r.uptime}%`
                                        )}
                                    </td>
                                    <td className="hidden text-body text-text-body md:table-cell">
                                        {r.avg_ms === null
                                            ? '—'
                                            : `${r.avg_ms} ms`}
                                    </td>
                                    <td>
                                        <ProjectStateDot
                                            state={r.project.state}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="mt-4 hidden flex-wrap items-center justify-between gap-3 text-caption text-text-muted md:flex">
                <ul className="flex flex-wrap items-end gap-x-5 gap-y-2">
                    {(Object.keys(dayLabel) as DayState[]).map((d) => (
                        <li key={d} className="flex items-end gap-1.5">
                            <span
                                className={cn(
                                    'w-2 rounded-[2px]',
                                    d === 'degraded' ? 'h-[7px]' : 'h-3',
                                    bar[d].split(' ')[1],
                                )}
                            />
                            {dayLabel[d]}
                        </li>
                    ))}
                </ul>
                <span>30 days ago → today</span>
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">
                <section className="rounded-card border border-line bg-surface px-[19px] pt-4 pb-4">
                    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-4">
                        <h2 className="text-[15px] font-semibold">
                            Alert rules
                        </h2>
                        <span className="text-small text-text-muted">
                            Per project
                        </span>
                    </div>
                    {rows.length === 0 ? (
                        <p className="mt-4 text-small text-text-muted">
                            Rules appear once you add a project.
                        </p>
                    ) : (
                        <ul>
                            {rows.map(({ project: p }) => (
                                <li
                                    key={p.id}
                                    className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
                                >
                                    <span>
                                        <span className="block text-body font-medium">
                                            {p.name}
                                        </span>
                                        <span className="block text-caption text-text-muted">
                                            {p.monitoring.paused
                                                ? 'Paused · no alerts'
                                                : `Alert after ${p.monitoring.alert_failed_checks} failed checks in a row`}
                                        </span>
                                    </span>
                                    <Link
                                        href={`/projects/${p.id}/settings`}
                                        className="text-small font-semibold text-success hover:underline"
                                    >
                                        Change
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="rounded-card border border-line bg-surface px-[19px] pt-4 pb-4">
                    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-4">
                        <h2 className="text-[15px] font-semibold">Incidents</h2>
                        <span className="text-small text-text-muted">
                            Last 30 days · {incidents.length}
                        </span>
                    </div>
                    {incidents.length === 0 ? (
                        <p className="mt-4 text-small text-text-muted">
                            No incidents in the last 30 days.
                        </p>
                    ) : (
                        <ul>
                            {incidents.map((inc) => (
                                <li
                                    key={inc.id}
                                    className="relative flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
                                >
                                    <span>
                                        <Link
                                            href={`/alerts/${inc.id}`}
                                            className="block text-body font-medium after:absolute after:inset-0 hover:underline"
                                        >
                                            {inc.title}
                                        </Link>
                                        <span className="block text-caption text-text-muted">
                                            {inc.project?.name} ·{' '}
                                            {ago(inc.started_at)}
                                        </span>
                                    </span>
                                    <span
                                        className={cn(
                                            'rounded-control px-2 py-[3px] text-caption font-semibold',
                                            inc.status === 'resolved'
                                                ? 'bg-surface-muted text-text-body'
                                                : 'bg-danger-surface text-tag-fixed-fg',
                                        )}
                                    >
                                        {inc.status === 'resolved'
                                            ? 'Resolved'
                                            : 'Open'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </VennAppLayout>
    );
}
