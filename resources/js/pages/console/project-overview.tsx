import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Banner } from '@/components/venn/banner';
import { Icon } from '@/components/venn/icon';
import { DeployStatus, ProjectStateDot } from '@/components/venn/status';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api, isApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
    ago,
    projectAddress,
    type ConsoleCheck,
    type ConsoleIncident,
    type ConsoleProject,
} from '@/types/console';

const card = 'surface-card';
const btnSecondary =
    'inline-flex h-8 items-center gap-2 rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted disabled:opacity-40';

/** W12 Project overview + W12b first check pending. Real data. */
export default function ProjectOverview({
    project,
    recentChecks,
    openIncidents,
}: {
    project: ConsoleProject;
    recentChecks: ConsoleCheck[];
    openIncidents: ConsoleIncident[];
}) {
    const [checking, setChecking] = useState(false);
    const d = project.latest_deployment;
    const address = projectAddress(project);
    const live = !!project.live_url;
    const canCheck = !project.monitoring.paused && live;

    const runCheck = () => {
        setChecking(true);
        api('POST', `projects/${project.id}/checks/run`)
            .then(() => {
                toast.success('Check done');
                router.reload();
            })
            .catch((e: unknown) =>
                toast.error(isApiError(e) ? e.message : 'Check failed to run.'),
            )
            .finally(() => setChecking(false));
    };

    return (
        <VennAppLayout title="Project overview" project={project}>
            <Head title={`${project.name} · Overview`} />

            {project.suspended_at && (
                <Banner icon="warn" title="This project is suspended.">
                    Venn took it down after a report. Checks and deploys are
                    off. If you think this is a mistake, contact us from the
                    Contact page and mention the project name.
                </Banner>
            )}

            <section
                aria-labelledby="prod-h"
                className={cn(card, 'overflow-hidden')}
            >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-[19px] py-[9px]">
                    <h2 id="prod-h" className="text-[15px] font-semibold">
                        {project.source === 'url'
                            ? 'Monitored URL'
                            : 'Production deployment'}
                    </h2>
                    <div className="flex flex-wrap gap-3">
                        {project.repo && (
                            <a
                                href={`https://github.com/${project.repo}`}
                                target="_blank"
                                rel="noreferrer"
                                className={btnSecondary}
                            >
                                <Icon name="repo" size={16} />
                                Repo
                            </a>
                        )}
                        <button
                            type="button"
                            onClick={runCheck}
                            disabled={!canCheck || checking}
                            className={btnSecondary}
                        >
                            <Icon
                                name="refresh"
                                size={14}
                                className={cn(checking && 'animate-spin')}
                            />
                            {checking ? 'Checking…' : 'Check now'}
                        </button>
                        {address && live && (
                            <a
                                href={`https://${address}`}
                                target="_blank"
                                rel="noreferrer"
                                className={btnSecondary}
                            >
                                Visit
                            </a>
                        )}
                    </div>
                </div>

                <div className="grid gap-6 p-5 lg:grid-cols-[300px_1fr] lg:gap-12 xl:gap-28">
                    <ResponseChart checks={recentChecks} project={project} />

                    <dl className="grid content-start gap-y-3.5 text-small sm:grid-cols-2 sm:gap-x-10">
                        <div className="sm:col-span-2">
                            <dt className="text-caption text-text-muted">
                                {project.source === 'url'
                                    ? 'URL'
                                    : 'Deployment'}
                            </dt>
                            <dd className="mt-1 font-mono font-medium break-all">
                                {address && live
                                    ? address
                                    : 'No address yet. Deploy first.'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-caption text-text-muted">
                                Status
                            </dt>
                            <dd className="mt-1">
                                <ProjectStateDot
                                    state={project.state}
                                    className="text-small font-semibold text-text-strong"
                                />
                            </dd>
                        </div>
                        <div>
                            <dt className="text-caption text-text-muted">
                                Last check
                            </dt>
                            <dd className="mt-1 font-semibold">
                                {ago(project.last_check_at)}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-caption text-text-muted">
                                Checks
                            </dt>
                            <dd className="mt-1 font-semibold">
                                {project.monitoring.paused
                                    ? 'Paused'
                                    : `Every ${project.monitoring.interval_minutes} min, alert after ${project.monitoring.alert_failed_checks} failed`}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-caption text-text-muted">
                                Created
                            </dt>
                            <dd className="mt-1 font-semibold">
                                {ago(project.created_at)}
                            </dd>
                        </div>
                        {project.source === 'github' && (
                            <div className="sm:col-span-2">
                                <dt className="text-caption text-text-muted">
                                    Source
                                </dt>
                                <dd className="mt-1 flex flex-wrap items-center gap-3 font-medium">
                                    <span className="flex items-center gap-2">
                                        <Icon name="branch" size={14} />
                                        {project.branch}
                                    </span>
                                    {d ? (
                                        <span className="flex items-center gap-2">
                                            <Icon name="commit" size={14} />
                                            <span className="font-mono">
                                                {d.commit_sha ?? '—'}
                                            </span>
                                            <DeployStatus status={d.status} />
                                        </span>
                                    ) : (
                                        <span className="text-text-muted">
                                            Not deployed yet
                                        </span>
                                    )}
                                </dd>
                            </div>
                        )}
                    </dl>
                </div>
            </section>

            {project.source === 'github' && !live && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-small lg:max-w-[760px]">
                    <p className="text-text-muted">
                        Deploy {project.branch} to get a vercel.app address.
                        Checks start after the first deploy is live.
                    </p>
                    <Link
                        href={`/projects/${project.id}/deployments`}
                        className="font-semibold underline"
                    >
                        Go to Deployments
                    </Link>
                </div>
            )}

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
                {openIncidents.length > 0 ? (
                    <section
                        aria-labelledby="active-alert"
                        className="rounded-card border border-danger-border bg-danger-surface p-[19px]"
                    >
                        <div className="flex items-center justify-between">
                            <h2
                                id="active-alert"
                                className="text-body font-semibold"
                            >
                                Active alert
                            </h2>
                            <span className="inline-flex h-[22px] items-center rounded-control bg-tag-fixed-bg px-2.5 text-caption font-semibold text-tag-fixed-fg">
                                {openIncidents.length} open
                            </span>
                        </div>
                        <ul className="mt-4 flex flex-col gap-3">
                            {openIncidents.map((i) => (
                                <li
                                    key={i.id}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <span>
                                        <span className="block text-body font-semibold">
                                            {i.title}
                                        </span>
                                        <span className="block text-caption text-text-muted">
                                            Started {ago(i.started_at)}
                                        </span>
                                    </span>
                                    <Link
                                        href={`/alerts/${i.id}`}
                                        className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90"
                                    >
                                        Open incident
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ) : (
                    <section className={cn(card, 'p-[19px]')}>
                        <h2 className="text-body font-semibold">Alerts</h2>
                        <p className="mt-4 text-small text-text-body">
                            {project.last_check_at
                                ? 'No open alerts. All checks are within the rules.'
                                : 'Nothing to report yet.'}
                        </p>
                    </section>
                )}

                <section className={cn(card, 'p-[19px]')}>
                    <div className="flex items-baseline justify-between">
                        <h2 className="text-body font-semibold">
                            Recent checks
                        </h2>
                        <span className="text-caption text-text-muted">
                            Last {recentChecks.length}
                        </span>
                    </div>
                    {recentChecks.length === 0 ? (
                        <p className="mt-4 text-small text-text-muted">
                            No checks yet.
                        </p>
                    ) : (
                        <ul className="mt-3">
                            {recentChecks.slice(0, 6).map((c) => (
                                <li
                                    key={c.id}
                                    className="flex items-center justify-between gap-3 border-t border-line py-2 text-small first:border-t-0"
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <span
                                            className={cn(
                                                'size-[7px] rounded-full',
                                                c.ok
                                                    ? 'bg-success'
                                                    : 'bg-danger',
                                            )}
                                        />
                                        {c.ok ? 'Up' : (c.error ?? 'Down')}
                                    </span>
                                    <span className="text-text-muted">
                                        {c.status_code ?? '—'},{' '}
                                        {c.response_time_ms !== null
                                            ? `${c.response_time_ms} ms`
                                            : '—'}
                                        , {ago(c.checked_at)}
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

/** Response times of the last checks; W12b placeholder before the first one. */
function ResponseChart({
    checks,
    project,
}: {
    checks: ConsoleCheck[];
    project: ConsoleProject;
}) {
    if (checks.length === 0) {
        return (
            <div className="flex min-h-[200px] flex-col rounded-field bg-surface-muted p-3">
                <p className="text-caption text-text-body">Response time</p>
                <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                    <p className="text-body font-semibold">
                        {project.monitoring.paused
                            ? 'Monitoring paused'
                            : 'First check pending'}
                    </p>
                    <p className="mt-1.5 text-caption text-text-muted">
                        {project.source === 'github' &&
                        !project.latest_deployment
                            ? 'Checks start after the first deploy.'
                            : 'Scheduled checks are not running yet. Press Check now to run one.'}
                    </p>
                </div>
            </div>
        );
    }

    const points = [...checks].reverse();
    const max = Math.max(...points.map((c) => c.response_time_ms ?? 0), 1);
    const last = points[points.length - 1];

    return (
        <div className="rounded-field bg-surface-muted p-3">
            <p className="text-caption text-text-body">
                Response time, last {points.length} checks
            </p>
            <p
                className={cn(
                    'mt-1 text-h4 font-bold',
                    !last.ok && 'text-danger',
                )}
            >
                {last.ok ? `${last.response_time_ms} ms` : 'Down'}
            </p>
            <div className="mt-3 flex h-24 items-end gap-[3px]" aria-hidden>
                {points.map((c, i) => (
                    <span
                        key={c.id}
                        title={`${c.ok ? `${c.response_time_ms} ms` : 'Down'}, ${ago(c.checked_at)}`}
                        className={cn(
                            'venn-grow w-full min-w-[3px] rounded-[2px]',
                            c.ok ? 'bg-uptime-up' : 'bg-danger',
                        )}
                        style={{
                            animationDelay: `${i * 18}ms`,
                            height: c.ok
                                ? `${Math.max(8, ((c.response_time_ms ?? 0) / max) * 100)}%`
                                : '100%',
                        }}
                    />
                ))}
            </div>
        </div>
    );
}
