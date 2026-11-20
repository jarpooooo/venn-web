import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/venn/icon';
import { RollbackDialog } from '@/components/venn/rollback-dialog';
import {
    HOUR_DEPLOY_INDEX,
    hourSeries,
    incidentTimeline,
    type TimelineTone,
} from '@/data/incident';
import { projects } from '@/data/projects';
import VennAppLayout from '@/layouts/venn/app-layout';
import { incident, useIncident } from '@/lib/mock-incident';
import { cn } from '@/lib/utils';

const card = 'rounded-card border border-line bg-surface';
const toneDot: Record<TimelineTone, string> = {
    danger: 'bg-danger',
    warn: 'bg-log-warn',
    deploy: 'bg-text-body',
    success: 'bg-success',
};

/** W16 Incident + W16b dialog Roll back (?rollback=1 membuka dialog). */
export default function Incident({ id }: { id: string }) {
    const project = projects.find((p) => p.slug === 'invoice-desk')!;
    const { url } = usePage();
    const params = new URLSearchParams(url.split('?')[1] ?? '');
    const to = params.get('to') ?? 'v1.8.1';
    const { rolledBack, muted, mutedUntil } = useIncident();
    const [dialog, setDialog] = useState(
        params.get('rollback') === '1' && !rolledBack,
    );
    const [watching, setWatching] = useState(false);
    const [, tick] = useState(0);

    // Hitung mundur label Mute setiap 30 detik
    useEffect(() => {
        if (!muted) {
            return;
        }

        const t = window.setInterval(() => tick((n) => n + 1), 30_000);

        return () => window.clearInterval(t);
    }, [muted]);

    const minutesLeft = mutedUntil
        ? Math.max(1, Math.ceil((mutedUntil - Date.now()) / 60_000))
        : 0;
    const status = rolledBack ? 'Resolved' : 'Open';

    return (
        <VennAppLayout title="Incident" project={project}>
            <Head title="Incident · Error rate above 4%" />

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex flex-wrap items-center gap-x-14 gap-y-2">
                        <h1 className="text-[22px] font-bold">
                            Error rate above 4%
                        </h1>
                        <StatusChip status={status} />
                    </div>
                    <p className="mt-1 text-small text-text-muted">
                        {project.name} · Production · started 12 min ago
                        <span className="sr-only"> · incident {id}</span>
                    </p>
                </div>
                {!rolledBack && (
                    <button
                        type="button"
                        onClick={() => {
                            if (muted) {
                                incident.unmute();
                                toast('Notifications back on');
                            } else {
                                incident.mute(60);
                                toast('Muted for 1 hour');
                            }
                        }}
                        className="inline-flex h-9 items-center gap-2.5 rounded-control border border-line-strong bg-surface px-4 text-small font-semibold hover:bg-surface-muted"
                    >
                        <Icon name={muted ? 'bell' : 'bellOff'} size={16} />
                        {muted ? `Unmute (${minutesLeft} min left)` : 'Mute 1h'}
                    </button>
                )}
            </div>

            <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_380px]">
                <div className="flex min-w-0 flex-col gap-5">
                    <section className={cn(card, 'p-5')}>
                        <div className="flex items-center justify-between">
                            <h2 className="text-body font-semibold">
                                Error rate
                            </h2>
                            <span className="text-caption text-text-muted">
                                Last hour
                            </span>
                        </div>
                        <HourChart />
                    </section>

                    <section className={card}>
                        <h2 className="border-b border-line px-5 py-3.5 text-body font-semibold">
                            What happened
                        </h2>
                        <ol className="relative px-5 py-4">
                            <span
                                aria-hidden
                                className="absolute top-6 bottom-7 left-[27px] w-px bg-line"
                            />
                            {rolledBack && (
                                <TimelineItem
                                    title="Rolled back to v1.8.1 by Fajar"
                                    detail="Health check passed · error rate falling"
                                    when="just now"
                                    tone="success"
                                />
                            )}
                            {incidentTimeline.map((t) => (
                                <TimelineItem key={t.title} {...t} />
                            ))}
                        </ol>
                    </section>
                </div>

                <aside className="flex flex-col gap-5">
                    {!rolledBack && !watching && (
                        <section className={card}>
                            <h2 className="border-b border-line px-5 py-3.5 text-body font-semibold">
                                Suggested action
                            </h2>
                            <div className="px-5 py-4">
                                <div className="flex gap-6">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-field bg-surface-muted">
                                        <Icon name="rollback" size={18} />
                                    </span>
                                    <span>
                                        <span className="block text-body font-semibold">
                                            Roll back to {to}
                                        </span>
                                        <span className="block text-caption text-text-muted">
                                            Live for 6 days · 9f21e0c
                                        </span>
                                    </span>
                                </div>
                                <p className="mt-3 text-caption leading-[18px] text-text-body">
                                    {to} ran clean for 6 days. Rollback takes
                                    about 30 s.
                                </p>
                                <div className="mt-3 flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setDialog(true)}
                                        className="inline-flex h-[30px] items-center gap-2 rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90"
                                    >
                                        <Icon name="rollback" size={14} />
                                        Roll back
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setWatching(true);
                                            toast(
                                                'Okay. We will keep watching the error rate.',
                                            );
                                        }}
                                        className="inline-flex h-[30px] items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                                    >
                                        Keep watching
                                    </button>
                                </div>
                            </div>
                        </section>
                    )}

                    {rolledBack && (
                        <section className={cn(card, 'p-5')}>
                            <p className="flex items-center gap-2 text-body font-semibold">
                                <Icon
                                    name="check"
                                    size={16}
                                    className="text-success"
                                />
                                Rolled back to v1.8.1
                            </p>
                            <p className="mt-2 text-caption text-text-body">
                                Production is healthy again. Fix main before the
                                next deploy.
                            </p>
                            <Link
                                href={`/projects/${project.slug}`}
                                className="mt-3 inline-flex h-[30px] items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                            >
                                View project
                            </Link>
                        </section>
                    )}

                    <section className={card}>
                        <h2 className="border-b border-line px-5 py-3.5 text-body font-semibold">
                            Details
                        </h2>
                        <dl className="flex flex-col gap-5 px-5 py-4 text-small">
                            {(
                                [
                                    [
                                        'Status',
                                        <StatusChip key="s" status={status} />,
                                    ],
                                    ['Environment', 'Production'],
                                    [
                                        'Error rate',
                                        <span
                                            key="e"
                                            className={
                                                rolledBack
                                                    ? ''
                                                    : 'text-tag-fixed-fg'
                                            }
                                        >
                                            {rolledBack ? '1.1%' : '4.2%'}
                                        </span>,
                                    ],
                                    [
                                        'p95 latency',
                                        rolledBack ? '238 ms' : '612 ms',
                                    ],
                                    ['Requests', '1,240/min'],
                                    ['Linked deploy', 'v1.8.2'],
                                ] as [string, React.ReactNode][]
                            ).map(([k, v]) => (
                                <div
                                    key={k}
                                    className="flex items-center justify-between"
                                >
                                    <dt className="text-text-body">{k}</dt>
                                    <dd className="font-medium">{v}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                </aside>
            </div>

            <RollbackDialog
                open={dialog}
                onOpenChange={setDialog}
                project={project.slug}
                from="v1.8.2"
                to={to}
            />
        </VennAppLayout>
    );
}

function StatusChip({ status }: { status: 'Open' | 'Resolved' }) {
    return (
        <span
            className={cn(
                'inline-flex h-[22px] items-center rounded-control px-2.5 text-caption font-semibold',
                status === 'Open'
                    ? 'bg-tag-fixed-bg text-tag-fixed-fg'
                    : 'bg-tag-new-bg text-tag-new-fg',
            )}
        >
            {status}
        </span>
    );
}

function TimelineItem({
    title,
    detail,
    when,
    tone,
}: {
    title: string;
    detail: string;
    when: string;
    tone: TimelineTone;
}) {
    return (
        <li className="relative flex gap-5 py-1.5">
            <span
                className={cn(
                    'relative mt-1.5 size-[7px] shrink-0 rounded-full',
                    toneDot[tone],
                )}
            />
            <span className="min-w-0 flex-1">
                <span className="block text-small font-semibold">{title}</span>
                <span className="block text-caption text-text-muted">
                    {detail}
                </span>
            </span>
            <span className="shrink-0 text-caption text-text-muted">
                {when}
            </span>
        </li>
    );
}

/** Grafik 60 menit dengan sumbu Y, ambang 4% dan penanda deploy. */
function HourChart() {
    const ref = useRef<HTMLDivElement>(null);
    const [w, setW] = useState(520);

    // Lebar grafik = lebar kotak, supaya teks tetap 11px di layar kecil
    useLayoutEffect(() => {
        const el = ref.current;

        if (!el) {
            return;
        }

        setW(Math.max(240, el.clientWidth - 34));
        const ro = new ResizeObserver(([e]) =>
            setW(Math.max(240, Math.round(e.contentRect.width) - 34)),
        );
        ro.observe(el);

        return () => ro.disconnect();
    }, []);

    const h = 170;
    const max = 6;
    const x = (i: number) => (i / (hourSeries.length - 1)) * w;
    const y = (v: number) => h - (v / max) * h;
    const d = hourSeries
        .map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
        .join(' ');
    const lastI = hourSeries.length - 1;

    return (
        <div className="mt-3 flex gap-3">
            <div ref={ref} className="min-w-0 flex-1">
                <svg
                    viewBox={`-34 -14 ${w + 34} ${h + 14}`}
                    className="h-auto w-full overflow-visible"
                    role="img"
                    aria-label="Error rate over the last hour. It jumps from about 0.4% to 4.8% right after deploy v1.8.2 and is 4.2% now."
                >
                    {[0, 3, 6].map((v) => (
                        <text
                            key={`l${v}`}
                            x={-10}
                            y={y(v) + 4}
                            textAnchor="end"
                            className="fill-text-muted text-[11px]"
                        >
                            {v}%
                        </text>
                    ))}
                    {[0, 3, 6].map((v) => (
                        <line
                            key={v}
                            x1={0}
                            x2={w}
                            y1={y(v)}
                            y2={y(v)}
                            className="stroke-line"
                        />
                    ))}
                    <line
                        x1={0}
                        x2={w}
                        y1={y(4)}
                        y2={y(4)}
                        className="stroke-danger"
                        strokeDasharray="4 4"
                        vectorEffect="non-scaling-stroke"
                    />
                    <text
                        x={6}
                        y={y(4) - 6}
                        className="fill-danger text-[11px]"
                    >
                        Alert at 4%
                    </text>
                    <line
                        x1={x(HOUR_DEPLOY_INDEX)}
                        x2={x(HOUR_DEPLOY_INDEX)}
                        y1={-10}
                        y2={h}
                        className="stroke-text-muted"
                        strokeDasharray="2 3"
                        vectorEffect="non-scaling-stroke"
                    />
                    <text
                        x={x(HOUR_DEPLOY_INDEX) + 4}
                        y={-2}
                        className="fill-text-muted text-[11px]"
                    >
                        Deploy v1.8.2
                    </text>
                    <path
                        d={d}
                        fill="none"
                        className="stroke-danger"
                        strokeWidth={2}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                    />
                    <circle
                        cx={x(lastI)}
                        cy={y(hourSeries[lastI])}
                        r={4}
                        className="fill-danger"
                    />
                </svg>
                <div className="mt-1 flex justify-between pl-[6%] text-caption text-text-muted">
                    <span>60 min ago</span>
                    <span>30 min ago</span>
                    <span>now</span>
                </div>
            </div>
        </div>
    );
}
