import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { LineChart } from '@/components/venn/line-chart';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ConsoleProject } from '@/types/console';

const ranges = ['24h', '7d', '30d'] as const;
type Range = (typeof ranges)[number];

type Series = { unit: string; points: { t: string; v: number }[] };
type Metrics = {
    data: { response_time: Series; uptime: Series; error_rate: Series };
    meta: {
        checks: number;
        uptime: number | null;
        error_rate: number | null;
        avg_response_ms: number | null;
    };
};

const xLabelsFor: Record<Range, string[]> = {
    '24h': ['24h ago', '16h ago', '8h ago', 'Now'],
    '7d': ['7d ago', '5d ago', '2d ago', 'Now'],
    '30d': ['30d ago', '20d ago', '10d ago', 'Now'],
};

/** W14b Project metrics. Real: response time, uptime and errors from Venn's own checks. */
export default function ProjectMetrics({
    project,
}: {
    project: ConsoleProject;
}) {
    const [range, setRange] = useState<Range>('24h');
    const [result, setResult] = useState<Metrics | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let current = true;
        setResult(null);
        setFailed(false);
        api<Metrics>('GET', `projects/${project.id}/metrics?range=${range}`)
            .then((r) => current && setResult(r))
            .catch(() => current && setFailed(true));

        return () => {
            current = false;
        };
    }, [project.id, range]);

    const x = xLabelsFor[range];
    const empty = result !== null && result.meta.checks === 0;

    return (
        <VennAppLayout title="Metrics" project={project}>
            <Head title={`${project.name} · Metrics`} />

            <div
                role="radiogroup"
                aria-label="Time range"
                className="inline-flex h-10 items-center gap-0.5 rounded-field border border-line-strong bg-surface p-0.5"
            >
                {ranges.map((r) => (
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

            {failed && (
                <p className="mt-5 text-body text-text-muted">
                    Could not load metrics. Try again.
                </p>
            )}
            {empty && (
                <p className="mt-5 text-body text-text-muted">
                    No checks in this range yet. Run a check from the overview.
                </p>
            )}

            {result && !empty && (
                <div className="mt-5 grid gap-5 lg:grid-cols-2">
                    <MetricCard
                        title="Response time"
                        value={
                            result.meta.avg_response_ms === null
                                ? '–'
                                : `${result.meta.avg_response_ms} ms`
                        }
                        note={`average of ${result.meta.checks} checks`}
                        points={scale(
                            result.data.response_time.points,
                            (m) => m,
                        )}
                        tone="strong"
                        xLabels={x}
                    />
                    <MetricCard
                        title="Uptime"
                        value={`${result.meta.uptime}%`}
                        note="checks that passed"
                        points={scale(result.data.uptime.points, () => 100, 0)}
                        xLabels={x}
                    />
                    <MetricCard
                        title="Error rate"
                        value={`${result.meta.error_rate}%`}
                        note="checks that failed"
                        points={scale(result.data.error_rate.points, (m) =>
                            Math.max(5, m),
                        )}
                        tone="danger"
                        xLabels={x}
                    />
                </div>
            )}
        </VennAppLayout>
    );
}

/** Values to 0..1 for the chart. `top` picks the value that sits at the top. */
function scale(
    points: { v: number }[],
    top: (max: number) => number,
    floor = 0,
): number[] {
    const max = Math.max(0, ...points.map((p) => p.v));
    const ceiling = top(max) || 1;

    return points.map((p) =>
        Math.min(1, Math.max(0, (p.v - floor) / (ceiling - floor))),
    );
}

function MetricCard({
    title,
    value,
    note,
    points,
    tone = 'success',
    xLabels,
}: {
    title: string;
    value: string;
    note: string;
    points: number[];
    tone?: 'success' | 'danger' | 'strong';
    xLabels: string[];
}) {
    return (
        <section className="rounded-card border border-line bg-surface p-[15px]">
            <h3 className="text-small text-text-body">{title}</h3>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <span className="text-[22px] font-bold">{value}</span>
                <span className="text-caption text-text-muted">{note}</span>
            </p>
            <LineChart
                className="mt-4"
                points={points}
                tone={tone}
                xLabels={xLabels}
            />
        </section>
    );
}
