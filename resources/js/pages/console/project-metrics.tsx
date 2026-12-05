import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { Banner } from '@/components/venn/banner';
import { LineChart } from '@/components/venn/line-chart';
// MOCK: request/latency/memory series need the Vercel log drain (not built).
import {
    metricRanges,
    metrics,
    xLabelsFor,
    type MetricRange,
} from '@/data/project-pages';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';
import type { ConsoleProject } from '@/types/console';

/**
 * W14b Project metrics. The project is real; the charts are sample data
 * until Venn reads Vercel's request logs, and the page says so.
 */
export default function ProjectMetrics({
    project,
}: {
    project: ConsoleProject;
}) {
    const [range, setRange] = useState<MetricRange>('6h');
    const m = metrics.healthy;
    const x = xLabelsFor[range];

    return (
        <VennAppLayout title="Metrics" project={project}>
            <Head title={`${project.name} · Metrics`} />

            <Banner icon="activity" title="Sample data">
                Request metrics come from Vercel logs, which Venn does not read
                yet. Real uptime and response times are on the{' '}
                <Link
                    href={`/projects/${project.id}`}
                    className="font-semibold underline"
                >
                    overview
                </Link>
                .
            </Banner>

            <div
                role="radiogroup"
                aria-label="Time range"
                className="inline-flex h-10 items-center gap-0.5 rounded-field border border-line-strong bg-surface p-0.5"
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

            <div className="mt-5 grid gap-5 opacity-80 lg:grid-cols-2">
                <MetricCard title="Requests" {...m.requests} xLabels={x} />
                <MetricCard
                    title="Error rate"
                    {...m.errorRate}
                    xLabels={x}
                    thresholdLabel="Alert at 4%"
                />
                <MetricCard
                    title="p95 latency"
                    {...m.p95}
                    xLabels={x}
                    tone="strong"
                />
                <MetricCard
                    title="Memory"
                    {...m.memory}
                    xLabels={x}
                    tone="strong"
                />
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
    xLabels,
}: {
    title: string;
    value: string;
    note: string;
    points: number[];
    tone?: 'success' | 'danger' | 'strong';
    threshold?: number;
    thresholdLabel?: string;
    xLabels: string[];
}) {
    return (
        <section className="rounded-card border border-line bg-surface p-[15px]">
            <h3 className="text-small text-text-body">{title} · sample</h3>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <span className="text-[22px] font-bold">{value}</span>
                <span className="text-caption text-text-muted">{note}</span>
            </p>
            <LineChart
                className="mt-4"
                points={points}
                tone={tone}
                threshold={threshold}
                thresholdLabel={thresholdLabel}
                xLabels={xLabels}
            />
        </section>
    );
}
