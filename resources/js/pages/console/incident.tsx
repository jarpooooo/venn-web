import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/venn/icon';
import { RollbackDialog } from '@/components/venn/rollback-dialog';
import { DeployStatus } from '@/components/venn/status';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api, isApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
    ago,
    type ConsoleCheck,
    type ConsoleDeployment,
    type ConsoleIncident,
    type ConsoleProject,
} from '@/types/console';

const btn =
    'inline-flex h-8 items-center gap-2 rounded-control px-3 text-small font-semibold disabled:opacity-40';

/** W16 Incident + W16b roll back. Real incident, checks and deploy. */
export default function Incident({
    incident,
    project,
    failedChecks,
    linkedDeployment,
    rollbackTarget,
}: {
    incident: ConsoleIncident;
    project: ConsoleProject;
    failedChecks: ConsoleCheck[];
    linkedDeployment: ConsoleDeployment | null;
    rollbackTarget: { target: string; version: string } | null;
}) {
    const [busy, setBusy] = useState(false);
    const [rollbackOpen, setRollbackOpen] = useState(false);
    const resolved = incident.status === 'resolved';

    const act = (action: 'acknowledge' | 'resolve') => {
        setBusy(true);
        api('POST', `incidents/${incident.id}/${action}`)
            .then(() => {
                toast.success(
                    action === 'resolve'
                        ? 'Incident resolved'
                        : 'Incident acknowledged',
                );
                router.reload();
            })
            .catch((e: unknown) =>
                toast.error(
                    isApiError(e)
                        ? e.message
                        : 'Could not update the incident.',
                ),
            )
            .finally(() => setBusy(false));
    };

    const timeline = [
        { at: incident.started_at, text: 'Incident opened' },
        ...failedChecks.map((c) => ({
            at: c.checked_at,
            text: `Check failed${c.status_code ? `: HTTP ${c.status_code}` : c.error ? `: ${c.error}` : ''}`,
        })),
        incident.acknowledged_at && {
            at: incident.acknowledged_at,
            text: 'Acknowledged',
        },
        incident.resolved_at && { at: incident.resolved_at, text: 'Resolved' },
    ]
        .filter((x): x is { at: string; text: string } => !!x)
        .sort((a, b) => a.at.localeCompare(b.at));

    return (
        <VennAppLayout title="Incident" project={project}>
            <Head title={incident.title} />

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <span
                        className={cn(
                            'inline-flex h-[22px] items-center rounded-control px-2.5 text-caption font-semibold',
                            resolved
                                ? 'bg-surface-muted text-text-body'
                                : 'bg-tag-fixed-bg text-tag-fixed-fg',
                        )}
                    >
                        {resolved
                            ? 'Resolved'
                            : incident.status === 'acknowledged'
                              ? 'Acknowledged'
                              : 'Open'}
                    </span>
                    <h1 className="mt-2 text-h3 font-bold">{incident.title}</h1>
                    <p className="mt-1 text-small text-text-muted">
                        {project.name} · started {ago(incident.started_at)}
                    </p>
                </div>
                {!resolved && (
                    <div className="flex flex-wrap gap-2">
                        {incident.status === 'open' && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => act('acknowledge')}
                                className={cn(
                                    btn,
                                    'border border-line-strong bg-surface hover:bg-surface-muted',
                                )}
                            >
                                Acknowledge
                            </button>
                        )}
                        {rollbackTarget && (
                            <button
                                type="button"
                                onClick={() => setRollbackOpen(true)}
                                className={cn(
                                    btn,
                                    'border border-line-strong bg-surface hover:bg-surface-muted',
                                )}
                            >
                                <Icon name="rollback" size={14} />
                                Roll back
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => act('resolve')}
                            className={cn(
                                btn,
                                'bg-brand text-brand-fg hover:opacity-90',
                            )}
                        >
                            Mark resolved
                        </button>
                    </div>
                )}
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                <section className="rounded-card border border-line bg-surface p-[19px]">
                    <h2 className="text-body font-semibold">Timeline</h2>
                    <ol className="mt-4 flex flex-col gap-3">
                        {timeline.map((t, i) => (
                            <li key={i} className="flex gap-3 text-small">
                                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-line-strong" />
                                <span>
                                    <span className="block font-medium">
                                        {t.text}
                                    </span>
                                    <span className="block text-caption text-text-muted">
                                        {new Date(t.at).toLocaleString()}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ol>
                </section>

                <section className="h-fit rounded-card border border-line bg-surface p-[19px]">
                    <h2 className="text-body font-semibold">Linked deploy</h2>
                    {linkedDeployment ? (
                        <div className="mt-3 text-small">
                            <p className="flex items-center gap-2">
                                <span className="font-mono font-semibold">
                                    {linkedDeployment.commit_sha ??
                                        linkedDeployment.id}
                                </span>
                                <DeployStatus
                                    status={linkedDeployment.status}
                                />
                            </p>
                            <p className="mt-1 text-text-muted">
                                {linkedDeployment.branch} ·{' '}
                                {ago(linkedDeployment.created_at)}
                            </p>
                        </div>
                    ) : (
                        <p className="mt-3 text-small text-text-muted">
                            No deploy happened right before this incident.
                        </p>
                    )}
                </section>
            </div>

            {rollbackTarget && (
                <RollbackDialog
                    open={rollbackOpen}
                    onOpenChange={setRollbackOpen}
                    project={project.name}
                    projectId={project.id}
                    targetId={rollbackTarget.target}
                    from={linkedDeployment?.commit_sha ?? 'the current deploy'}
                    to={rollbackTarget.version}
                />
            )}
        </VennAppLayout>
    );
}
