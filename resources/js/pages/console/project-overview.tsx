import { Head, Link, usePage } from '@inertiajs/react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Banner,
    bannerPrimary,
    bannerSecondary,
} from '@/components/venn/banner';
import { Icon } from '@/components/venn/icon';
import { Sparkline, StatusDot } from '@/components/venn/status';
import { alerts } from '@/data/alerts';
import { ROLLBACK_INDEX, rolledBackSeries } from '@/data/incident';
import { getProjectDetails, type ProjectDetails } from '@/data/project-details';
import { projects } from '@/data/projects';
import type { Project } from '@/data/types';
import VennAppLayout from '@/layouts/venn/app-layout';
import { useIncident } from '@/lib/mock-incident';
import { cn } from '@/lib/utils';

const card = 'rounded-card border border-line bg-surface';
const btnSecondary =
    'inline-flex h-8 items-center gap-2 rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted';

/** W12 Project overview. */
export default function ProjectOverview({ slug }: { slug: string }) {
    const found = projects.find((p) => p.slug === slug);
    const { rolledBack } = useIncident();
    const { url } = usePage();
    // Mock: ?state=pending (W12b) or ?state=suspended (W12c). TODO(real): project status from API.
    const stateParam = new URLSearchParams(url.split('?')[1] ?? '').get(
        'state',
    );
    const state: CardState =
        stateParam === 'pending' || stateParam === 'suspended'
            ? stateParam
            : 'normal';

    if (!found) {
        return <NotFound slug={slug} />;
    }

    // W17: invoice-desk setelah roll back ke v1.8.1
    const rolled = rolledBack && found.slug === 'invoice-desk';
    const project: Project = rolled
        ? { ...found, status: 'live', version: 'v1.8.1' }
        : found;
    const base = getProjectDetails(found);
    const d: ProjectDetails = rolled
        ? {
              ...base,
              deploymentUrl: 'invoice-desk-v181-p7q2.venn',
              createdAgo: 'Just now',
              createdBy: 'Fajar · rollback',
              commit: { sha: '9f21e0c', message: 'Add invoice export' },
              errorSeries: rolledBackSeries,
              deployIndex: ROLLBACK_INDEX,
              metrics: {
                  ...base.metrics,
                  errorRate: '1.1%',
                  p95: '238 ms',
                  errorSeries: [
                      0.1, 0.1, 0.12, 0.1, 0.3, 0.6, 0.75, 0.5, 0.25, 0.15,
                  ],
                  p95Series: [
                      0.6, 0.6, 0.58, 0.6, 0.55, 0.45, 0.35, 0.3, 0.25, 0.2,
                  ],
              },
          }
        : state === 'pending'
          ? {
                ...base,
                createdAgo: 'just now',
                metrics: {
                    ...base.metrics,
                    requests: '—',
                    errorRate: '—',
                    p95: '—',
                    requestSeries: [],
                    errorSeries: [],
                    p95Series: [],
                },
            }
          : base;
    const alert =
        rolled || state === 'pending'
            ? undefined
            : alerts.find((a) => a.open && a.project === project.slug);

    return (
        <VennAppLayout title="Project overview" project={project}>
            <Head title={`${project.name} · Overview`} />

            {state === 'suspended' && (
                <Banner
                    icon="warn"
                    title="This project is suspended"
                    className="border border-danger-border bg-danger-surface"
                    actions={
                        <>
                            <Link href="/contact" className={bannerPrimary}>
                                Contact support
                            </Link>
                            <Link href="/terms" className={bannerSecondary}>
                                Read the terms
                            </Link>
                        </>
                    }
                >
                    We paused {project.name} because it may break the acceptable
                    use rules. Deploys and checks are off until we review it.
                </Banner>
            )}

            <ProductionCard
                project={project}
                d={d}
                rolled={rolled}
                state={state}
            />

            {rolled ? (
                <div
                    role="note"
                    className="mt-3 rounded-field border border-tag-improved-fg/30 bg-tag-improved-bg px-4 py-2.5 text-small text-tag-improved-fg"
                >
                    <p className="font-semibold">
                        Fix main before the next deploy
                    </p>
                    <p className="mt-0.5">
                        main still contains 3bc7875 “Fix payment retry”.
                        Deploying main brings the error back.
                    </p>
                </div>
            ) : (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-small lg:max-w-[760px]">
                    <p className="text-text-muted">
                        To update your Production deployment, run Deploy from
                        the {d.branch} branch.
                    </p>
                    <Link
                        href="/docs/deploy-from-the-app"
                        className="font-semibold underline"
                    >
                        Read the deploy docs
                    </Link>
                </div>
            )}

            <div
                className={cn(
                    'grid gap-5 lg:grid-cols-3',
                    rolled ? 'mt-3' : 'mt-6',
                )}
            >
                {rolled ? (
                    <ResolvedCard />
                ) : alert ? (
                    <section
                        aria-labelledby="active-alert"
                        className={cn(
                            'rounded-card border border-danger-border bg-danger-surface p-[19px]',
                            state === 'suspended' &&
                                '[&_a]:pointer-events-none [&_a]:opacity-40',
                        )}
                    >
                        <div className="flex items-center justify-between">
                            <h2
                                id="active-alert"
                                className="text-body font-semibold"
                            >
                                Active alert
                            </h2>
                            <span className="inline-flex h-[22px] items-center rounded-control bg-tag-fixed-bg px-2.5 text-caption font-semibold text-tag-fixed-fg">
                                1 open
                            </span>
                        </div>
                        <div className="mt-4 flex gap-6">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-field bg-danger-icon-bg text-danger">
                                <Icon name="bell" size={18} />
                            </span>
                            <span>
                                <span className="block text-body font-semibold">
                                    {alert.title}
                                </span>
                                <span className="block text-caption text-text-muted">
                                    {project.name} · {project.environment}
                                </span>
                            </span>
                        </div>
                        <ul className="mt-5 flex flex-col gap-2 text-caption text-text-body">
                            <li>Started {alert.when}</li>
                            <li>
                                Linked to deploy {project.version} (
                                {d.createdAgo})
                            </li>
                            <li>
                                Error 5xx {d.metrics.errorRate} · p95{' '}
                                {d.metrics.p95}
                            </li>
                        </ul>
                        <div className="mt-5 flex flex-wrap gap-3">
                            <Link
                                href={`/alerts/${alert.id}`}
                                className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90"
                            >
                                Open incident
                            </Link>
                            <Link
                                href={`/alerts/${alert.id}?rollback=1`}
                                className={btnSecondary}
                            >
                                Roll back
                            </Link>
                        </div>
                    </section>
                ) : state === 'pending' ? (
                    <section className={cn(card, 'p-[19px]')}>
                        <h2 className="text-body font-semibold">Alerts</h2>
                        <p className="mt-4 text-small text-text-body">
                            Nothing to report yet. An alert opens after 3 failed
                            checks in a row.
                        </p>
                    </section>
                ) : (
                    <section className={cn(card, 'p-[19px]')}>
                        <h2 className="text-body font-semibold">Alerts</h2>
                        <div className="mt-6 flex items-center gap-3 text-small text-text-muted">
                            <span className="flex size-9 items-center justify-center rounded-field bg-tag-new-bg text-tag-new-fg">
                                <Icon name="check" size={18} />
                            </span>
                            No open alerts. All checks are within the rules.
                        </div>
                    </section>
                )}

                <MetricsCard d={d} alerting={!!alert} />
                <LocalCard d={d} project={project} />
            </div>
        </VennAppLayout>
    );
}

/* ---------- Production deployment ---------- */

function ProductionCard({
    project: p,
    d,
    rolled,
    state = 'normal',
}: {
    project: Project;
    d: ProjectDetails;
    rolled: boolean;
    state?: CardState;
}) {
    return (
        <section
            aria-labelledby="prod-h"
            className={cn(card, 'overflow-hidden')}
        >
            <div className="flex items-center justify-between gap-3 border-b border-line px-[19px] py-[9px]">
                <h2 id="prod-h" className="text-[15px] font-semibold">
                    Production deployment
                </h2>
                <div className="flex gap-3">
                    <a
                        href={`https://${d.repo}`}
                        target="_blank"
                        rel="noreferrer"
                        className={btnSecondary}
                    >
                        <Icon name="repo" size={16} />
                        Repo
                    </a>
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            disabled={state === 'suspended'}
                            className={cn(btnSecondary, 'disabled:opacity-40')}
                        >
                            Visit
                            <Icon name="chev" size={12} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {[p.domain, d.deploymentUrl].map((url) => (
                                <DropdownMenuItem key={url} asChild>
                                    <a
                                        href={`https://${url}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {url}
                                    </a>
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <div className="grid gap-6 p-[19px] lg:grid-cols-[300px_1fr] lg:gap-12 xl:gap-28">
                {state === 'pending' ? (
                    <PendingPreview />
                ) : (
                    <ErrorPreview
                        d={d}
                        alerting={p.status === 'alert'}
                        version={p.version}
                        rolled={rolled}
                    />
                )}

                <dl className="grid content-start gap-y-3.5 text-small sm:grid-cols-2 sm:gap-x-10">
                    <div className="sm:col-span-2">
                        <dt className="text-caption text-text-muted">
                            Deployment
                        </dt>
                        <dd className="mt-1 font-mono font-medium">
                            {d.deploymentUrl}
                        </dd>
                    </div>
                    <div className="sm:col-span-2">
                        <dt className="text-caption text-text-muted">
                            Domains
                        </dt>
                        <dd className="mt-1 font-semibold">{p.domain}</dd>
                    </div>
                    <div>
                        <dt className="text-caption text-text-muted">Status</dt>
                        <dd className="mt-1">
                            {state === 'normal' ? (
                                <StatusDot
                                    status={p.status}
                                    className="text-small font-semibold text-text-strong"
                                />
                            ) : (
                                <span className="inline-flex items-center gap-1.5 font-semibold">
                                    <span
                                        className={cn(
                                            'size-[7px] rounded-full',
                                            state === 'suspended'
                                                ? 'bg-danger'
                                                : 'bg-text-muted',
                                        )}
                                    />
                                    {state === 'suspended'
                                        ? 'Suspended'
                                        : 'First check pending'}
                                </span>
                            )}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-caption text-text-muted">
                            Created
                        </dt>
                        <dd className="mt-1 font-semibold">
                            {d.createdAgo} by {d.createdBy}
                        </dd>
                    </div>
                    <div className="sm:col-span-2">
                        <dt className="text-caption text-text-muted">Source</dt>
                        <dd className="mt-1 flex flex-col gap-1">
                            <span className="flex items-center gap-2 font-medium">
                                <Icon name="branch" size={14} />
                                {d.branch}
                            </span>
                            <span className="flex items-center gap-2">
                                <Icon name="commit" size={14} />
                                <span className="font-mono">
                                    {d.commit.sha}
                                </span>
                                {d.commit.message}
                            </span>
                        </dd>
                    </div>
                </dl>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line px-[17px] py-3.5">
                <span className="flex items-center gap-3 text-body font-semibold">
                    <img
                        src="/img/Untitled/logo-1.svg"
                        alt=""
                        className="h-4 w-auto"
                    />
                    Runtime matches local
                </span>
                <span className="text-small text-text-muted">
                    {d.runtime} in production and on this computer
                </span>
            </div>
        </section>
    );
}

type CardState = 'normal' | 'pending' | 'suspended';

/** W12b: no checks yet, so no chart. */
function PendingPreview() {
    return (
        <div className="flex min-h-[200px] flex-col rounded-field bg-surface-muted p-3">
            <p className="text-caption text-text-body">Error rate</p>
            <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                <p className="text-body font-semibold">First check pending</p>
                <p className="mt-1.5 text-caption text-text-muted">
                    Venn checks this project every 5 minutes. The chart fills in
                    after the first check.
                </p>
            </div>
        </div>
    );
}

/** Grafik error rate 20 menit: garis, ambang alert, penanda deploy. */
function ErrorPreview({
    d,
    alerting,
    version,
    rolled = false,
}: {
    d: ProjectDetails;
    alerting: boolean;
    version: string;
    rolled?: boolean;
}) {
    const w = 272;
    const h = 80;
    const max = Math.max(d.threshold * 1.4, ...d.errorSeries);
    const x = (i: number) => (i / (d.errorSeries.length - 1)) * w;
    const y = (v: number) => h - (v / max) * h;
    const path = d.errorSeries
        .map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
        .join(' ');
    const last = d.errorSeries[d.errorSeries.length - 1];
    const peak = Math.max(...d.errorSeries);
    // Mode rollback: merah sampai titik rollback, lalu hijau
    const before = d.errorSeries
        .slice(0, d.deployIndex + 1)
        .map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
        .join(' ');
    const after = d.errorSeries
        .slice(d.deployIndex)
        .map(
            (v, i) =>
                `${i ? 'L' : 'M'}${x(i + d.deployIndex).toFixed(1)} ${y(v).toFixed(1)}`,
        )
        .join(' ');

    return (
        <div className="w-full max-w-[400px] rounded-field border border-line bg-surface-subtle px-3.5 pt-3 pb-3 lg:max-w-none">
            <p className="text-caption font-medium text-text-muted">
                Error rate · last 20 min
            </p>
            <p
                className={cn(
                    'mt-1 text-h4 font-semibold',
                    alerting ? 'text-danger' : 'text-text-strong',
                )}
            >
                {last.toFixed(1)}%
                {rolled && (
                    <span className="ml-2 text-caption font-normal text-text-muted">
                        down from {peak.toFixed(1)}% peak
                    </span>
                )}
            </p>
            <svg
                viewBox={`0 -14 ${w} ${h + 18}`}
                className="mt-1 h-auto w-full overflow-visible"
                role="img"
                aria-label={`Error rate chart, currently ${last.toFixed(1)}%, alert threshold ${d.threshold}%`}
            >
                <line
                    x1={0}
                    x2={w}
                    y1={y(d.threshold)}
                    y2={y(d.threshold)}
                    className="stroke-text-muted"
                    strokeDasharray="3 3"
                />
                <text
                    x={0}
                    y={y(d.threshold) - 4}
                    className="fill-danger text-[11px] font-medium"
                >
                    Alert at {d.threshold}%
                </text>
                <line
                    x1={x(d.deployIndex)}
                    x2={x(d.deployIndex)}
                    y1={-6}
                    y2={h}
                    className="stroke-text-muted"
                    strokeDasharray="2 3"
                />
                <text
                    x={x(d.deployIndex) - 6}
                    y={-8}
                    textAnchor="end"
                    className={cn(
                        'text-[11px]',
                        rolled ? 'fill-success' : 'fill-text-muted font-mono',
                    )}
                >
                    {rolled ? 'rollback' : version}
                </text>
                {rolled ? (
                    <>
                        <path
                            d={before}
                            fill="none"
                            className="stroke-danger"
                            strokeWidth={2}
                            strokeLinejoin="round"
                        />
                        <path
                            d={after}
                            fill="none"
                            className="stroke-success"
                            strokeWidth={2}
                            strokeLinejoin="round"
                        />
                    </>
                ) : (
                    <path
                        d={path}
                        fill="none"
                        className={
                            alerting ? 'stroke-danger' : 'stroke-success'
                        }
                        strokeWidth={2}
                        strokeLinejoin="round"
                    />
                )}
            </svg>
        </div>
    );
}

/* ---------- Metrics + Local ---------- */

function MetricsCard({
    d,
    alerting,
}: {
    d: ProjectDetails;
    alerting: boolean;
}) {
    const rows = [
        {
            k: 'Requests',
            v: d.metrics.requests,
            s: d.metrics.requestSeries,
            tone: 'success' as const,
        },
        {
            k: 'Error rate',
            v: d.metrics.errorRate,
            s: d.metrics.errorSeries,
            tone: alerting ? ('danger' as const) : ('success' as const),
            danger: alerting,
        },
        {
            k: 'p95 latency',
            v: d.metrics.p95,
            s: d.metrics.p95Series,
            tone: 'success' as const,
        },
    ];

    return (
        <section aria-labelledby="metrics-h" className={cn(card, 'p-[19px]')}>
            <div className="flex items-baseline gap-6">
                <h2 id="metrics-h" className="text-body font-semibold">
                    Metrics
                </h2>
                <span className="text-small text-text-muted">6h</span>
            </div>
            <dl className="mt-3">
                {rows.map((r, i) => (
                    <div
                        key={r.k}
                        className={cn(
                            'flex items-center justify-between gap-4 py-2',
                            i > 0 && 'border-t border-line',
                        )}
                    >
                        <div>
                            <dt className="text-caption text-text-muted">
                                {r.k}
                            </dt>
                            <dd
                                className={cn(
                                    'text-lead leading-tight font-bold',
                                    r.danger && 'text-tag-fixed-fg',
                                )}
                            >
                                {r.v}
                            </dd>
                        </div>
                        <Sparkline
                            points={r.s}
                            tone={r.tone}
                            width={126}
                            height={28}
                        />
                    </div>
                ))}
            </dl>
        </section>
    );
}

function LocalCard({ d, project }: { d: ProjectDetails; project: Project }) {
    const rows = [
        {
            icon: 'server' as const,
            label: d.runtime,
            chip: d.local.runtimeInstalled ? 'Installed' : 'Missing',
            good: d.local.runtimeInstalled,
        },
        {
            icon: 'server' as const,
            label: 'Local server',
            chip: d.local.serverRunning ? 'Running' : 'Stopped',
            good: d.local.serverRunning,
        },
        {
            icon: 'hammer' as const,
            label: 'Last local build',
            chip: `${d.local.lastBuild.ok ? 'OK' : 'Failed'} · ${d.local.lastBuild.ago}`,
            good: d.local.lastBuild.ok,
            plain: true,
        },
    ];

    return (
        <section aria-labelledby="local-h" className={cn(card, 'p-[19px]')}>
            <h2 id="local-h" className="text-body font-semibold">
                Local environment
            </h2>
            <ul className="mt-4 flex flex-col gap-2">
                {rows.map((r) => (
                    <li
                        key={r.label}
                        className="flex h-10 items-center gap-3 rounded-field bg-surface-muted px-3 text-small font-medium"
                    >
                        <Icon name={r.icon} size={16} />
                        <span className="flex-1">{r.label}</span>
                        <span
                            className={cn(
                                'text-caption font-semibold',
                                r.plain
                                    ? r.good
                                        ? 'text-success'
                                        : 'text-danger'
                                    : cn(
                                          'inline-flex h-[22px] items-center rounded-control px-2.5',
                                          r.good
                                              ? 'bg-tag-new-bg text-tag-new-fg'
                                              : 'bg-surface text-text-body',
                                      ),
                            )}
                        >
                            {r.chip}
                        </span>
                    </li>
                ))}
            </ul>
            <a
                href={`venn://open/${project.slug}`}
                className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-2 rounded-control border border-line-strong bg-surface text-small font-semibold hover:bg-surface-muted"
            >
                <Icon name="deploy" size={14} />
                Open in desktop app
            </a>
        </section>
    );
}

function NotFound({ slug }: { slug: string }) {
    return (
        <VennAppLayout title="Project not found">
            <Head title="Project not found" />
            <div className="flex min-h-[60svh] flex-col items-center justify-center text-center">
                <h2 className="text-h4 font-bold">
                    No project called “{slug}”
                </h2>
                <p className="mt-2 text-body text-text-muted">
                    It may have been renamed or removed.
                </p>
                <Link
                    href="/projects"
                    className="mt-5 inline-flex h-10 items-center rounded-control bg-brand px-4 text-body font-semibold text-brand-fg"
                >
                    Back to projects
                </Link>
            </div>
        </VennAppLayout>
    );
}

/** W17: kartu alert yang sudah selesai setelah roll back. */
function ResolvedCard() {
    return (
        <section aria-labelledby="resolved-h" className={cn(card, 'p-[19px]')}>
            <div className="flex items-center justify-between">
                <h2 id="resolved-h" className="text-body font-semibold">
                    Alert resolved
                </h2>
                <span className="inline-flex h-[22px] items-center rounded-control bg-tag-new-bg px-2.5 text-caption font-semibold text-tag-new-fg">
                    Resolved
                </span>
            </div>
            <div className="mt-4 flex gap-6">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-field bg-tag-new-bg text-tag-new-fg">
                    <Icon name="check" size={18} />
                </span>
                <span>
                    <span className="block text-body font-semibold">
                        Error rate above 4%
                    </span>
                    <span className="block text-caption text-text-muted">
                        invoice-desk · Production
                    </span>
                </span>
            </div>
            <ul className="mt-5 flex flex-col gap-2 text-caption text-text-body">
                <li>Rolled back to v1.8.1 in 28 s</li>
                <li>Health check passed</li>
                <li>Error rate 1.1% and falling</li>
            </ul>
            <Link
                href="/alerts/alert_1"
                className="mt-5 inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90"
            >
                View incident
            </Link>
        </section>
    );
}
