import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Icon } from '@/components/venn/icon';
import { LineChart } from '@/components/venn/line-chart';
import { getProjectDetails } from '@/data/project-details';
import {
    DEPLOY_AT,
    errorRoutes,
    metricRanges,
    metrics,
    xLabelsFor,
    type MetricRange,
} from '@/data/project-pages';
import { projects } from '@/data/projects';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';
import { ProjectNotFound } from './project-runtimes';

const card = 'rounded-card border border-line bg-surface p-[15px]';
const btnSecondary =
    'inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted';

/** W14b Project metrics. Mock data. TODO(real): GET /api/v1/projects/{id}/metrics?range=. */
export default function ProjectMetrics({ slug }: { slug: string }) {
    const project = projects.find((p) => p.slug === slug);
    const [range, setRange] = useState<MetricRange>('6h');
    const [env, setEnv] = useState('Production');

    if (!project) {
        return <ProjectNotFound slug={slug} />;
    }

    const d = getProjectDetails(project);
    const alerting = project.status === 'alert';
    const m = alerting ? metrics.alerting : metrics.healthy;
    const x = xLabelsFor[range];
    const marker = alerting ? DEPLOY_AT : undefined;

    return (
        <VennAppLayout title="Metrics" project={project}>
            <Head title={`${project.name} · Metrics`} />

            <div className="flex flex-wrap items-center gap-3">
                <div
                    role="radiogroup"
                    aria-label="Time range"
                    className="flex h-10 items-center gap-0.5 rounded-field border border-line-strong bg-surface p-0.5"
                >
                    {metricRanges.map((r) => (
                        <button
                            key={r}
                            type="button"
                            role="radio"
                            aria-checked={range === r}
                            onClick={() => setRange(r)}
                            className={cn(
                                'h-[34px] w-12 rounded-control text-small',
                                range === r
                                    ? 'bg-surface-muted font-semibold'
                                    : 'font-medium text-text-body hover:bg-surface-subtle',
                            )}
                        >
                            {r}
                        </button>
                    ))}
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex h-10 min-w-[166px] items-center justify-between gap-3 rounded-field border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted">
                        {env}
                        <Icon name="chev" size={14} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                        <DropdownMenuRadioGroup
                            value={env}
                            onValueChange={setEnv}
                        >
                            <DropdownMenuRadioItem value="Production">
                                Production
                            </DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="Staging">
                                Staging
                            </DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>

                <div className="flex flex-wrap items-center gap-3 lg:ml-auto">
                    <span className="text-small">
                        <span className="font-semibold">{project.version}</span>{' '}
                        <span className="font-mono text-text-muted">
                            {d.commit.sha}
                        </span>{' '}
                        <span className="text-text-muted">
                            {d.commit.message} · {d.createdAgo}
                        </span>
                    </span>
                    {alerting && (
                        <>
                            <Link
                                href="/alerts/alert_1?rollback=1"
                                className={btnSecondary}
                            >
                                Roll back to v1.8.1
                            </Link>
                            <Link
                                href="/alerts/alert_1"
                                className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90"
                            >
                                Open incident
                            </Link>
                        </>
                    )}
                </div>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <MetricCard
                    title="Requests"
                    {...m.requests}
                    xLabels={x}
                    deployAt={marker}
                    deployLabel={project.version}
                />
                <MetricCard
                    title="Error rate"
                    {...m.errorRate}
                    xLabels={x}
                    deployAt={marker}
                    deployLabel={project.version}
                    tone={alerting ? 'danger' : 'success'}
                    thresholdLabel="Alert at 4%"
                    badge={alerting ? 'Above alert' : undefined}
                />
                <MetricCard
                    title="p95 latency"
                    {...m.p95}
                    xLabels={x}
                    deployAt={marker}
                    deployLabel={project.version}
                    tone="strong"
                />
                <MetricCard
                    title="Memory"
                    {...m.memory}
                    xLabels={x}
                    deployAt={marker}
                    deployLabel={project.version}
                    tone="strong"
                />
            </div>

            <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15px] font-semibold">
                    Routes with most errors
                </h2>
                <span className="text-small text-text-muted">
                    Last {range} · {env}
                </span>
            </div>
            <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
                <table className="w-full min-w-[640px] text-left">
                    <thead className="bg-surface-subtle text-caption text-text-muted">
                        <tr>
                            <th className="px-[19px] py-3 font-medium">
                                Route
                            </th>
                            <th className="py-3 font-medium">Requests</th>
                            <th className="py-3 font-medium">Error rate</th>
                            <th className="py-3 font-medium">p95</th>
                        </tr>
                    </thead>
                    <tbody>
                        {errorRoutes.map((r) => (
                            <tr
                                key={r.route}
                                className="h-11 border-t border-line"
                            >
                                <td className="px-[19px] font-mono text-small">
                                    {r.route}
                                </td>
                                <td className="text-small text-text-body">
                                    {r.requests}
                                </td>
                                <td
                                    className={cn(
                                        'text-small',
                                        r.high && alerting
                                            ? 'font-semibold text-danger'
                                            : 'text-text-body',
                                    )}
                                >
                                    {r.errorRate}
                                </td>
                                <td className="text-small text-text-body">
                                    {r.p95}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </VennAppLayout>
    );
}

function MetricCard({
    title,
    value,
    note,
    points,
    tone = 'success',
    threshold,
    thresholdLabel,
    deployAt,
    deployLabel,
    xLabels,
    badge,
}: {
    title: string;
    value: string;
    note: string;
    points: number[];
    tone?: 'success' | 'danger' | 'strong';
    threshold?: number;
    thresholdLabel?: string;
    deployAt?: number;
    deployLabel?: string;
    xLabels: string[];
    badge?: string;
}) {
    return (
        <section className={card}>
            <div className="flex items-start justify-between gap-3">
                <h3 className="text-small text-text-body">{title}</h3>
                {badge && (
                    <span className="rounded-control bg-danger-surface px-2 py-[3px] text-caption font-semibold text-tag-fixed-fg">
                        {badge}
                    </span>
                )}
            </div>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <span
                    className={cn(
                        'text-[22px] font-bold',
                        tone === 'danger' && 'text-danger',
                    )}
                >
                    {value}
                </span>
                <span className="text-caption text-text-muted">{note}</span>
            </p>
            <LineChart
                className="mt-4"
                points={points}
                tone={tone}
                threshold={threshold}
                thresholdLabel={thresholdLabel}
                deployAt={deployAt}
                deployLabel={deployLabel}
                xLabels={xLabels}
            />
        </section>
    );
}
