import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Avatar,
    Card,
    ExternalAddress,
    Fact,
    ProjectStatus,
    ReportStatusText,
    Tag,
    buttonClass,
    dangerOutlineClass,
    dangerSolidClass,
    dateFmt,
} from '@/components/admin/ui';
import { Icon } from '@/components/venn/icon';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminOwner, AdminProject, AdminReport } from '@/types/admin';

type Props = {
    report: AdminReport & {
        details: string | null;
        review_note: string | null;
        reviewed_at: string | null;
    };
    project: (AdminProject & { owner: AdminOwner | null }) | null;
    others: AdminReport[];
};

export default function Report({ report, project, others }: Props) {
    const [note, setNote] = useState(report.review_note ?? '');
    const [confirm, setConfirm] = useState(false);
    const [emailOwner, setEmailOwner] = useState(true);
    const [busy, setBusy] = useState(false);
    const errors = usePage().props.errors as Record<string, string | undefined>;

    const down = report.status === 'taken_down';
    const closed = down || report.status === 'dismissed';

    const act = (action: string, extra: Record<string, unknown> = {}) => {
        setBusy(true);
        router.post(
            `/admin/reports/${report.id}/${action}`,
            { note: note || null, ...extra },
            {
                preserveScroll: true,
                onFinish: () => {
                    setBusy(false);
                    setConfirm(false);
                },
            },
        );
    };

    return (
        <AdminLayout
            title={report.id}
            breadcrumb={
                <>
                    <Link
                        href="/admin/reports"
                        className="text-text-muted hover:underline"
                    >
                        Reports
                    </Link>{' '}
                    / {report.id}
                </>
            }
        >
            <Head title={`Report ${report.id}`} />

            {down && (
                <div
                    role="status"
                    className="mb-5 flex items-start gap-2.5 rounded-field border border-danger-border bg-danger-surface px-4 py-3 text-small"
                >
                    <Icon name="warn" size={18} className="mt-px text-danger" />
                    <p>
                        <strong className="font-semibold">
                            Project suspended.
                        </strong>{' '}
                        {project?.name} was taken down on{' '}
                        {dateFmt(report.reviewed_at, true)} UTC.
                    </p>
                </div>
            )}

            <div className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                <div className="min-w-0">
                    <h1 className="text-[26px] leading-8 font-bold tracking-[-0.02em] md:text-[30px] md:leading-9">
                        {report.reason_label}
                    </h1>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-text-muted">
                        <span>
                            Report {report.id}, received{' '}
                            {dateFmt(report.created_at, true)}
                        </span>
                        <ReportStatusText status={report.status} />
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {down ? (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => act('restore')}
                            className={buttonClass}
                        >
                            Restore project
                        </button>
                    ) : (
                        <>
                            {report.status === 'received' && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => act('review')}
                                    className={buttonClass}
                                >
                                    Mark in review
                                </button>
                            )}
                            {report.status !== 'dismissed' && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => act('dismiss')}
                                    className={buttonClass}
                                >
                                    Dismiss report
                                </button>
                            )}
                            {project && (
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setConfirm(true)}
                                    className={dangerOutlineClass}
                                >
                                    Take down project
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {errors?.report && (
                <p role="alert" className="mb-4 text-small text-danger">
                    {errors.report}
                </p>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <div className="flex min-w-0 flex-col gap-6">
                    <Card title="Report">
                        <dl>
                            <Fact label="Reported address">
                                <ExternalAddress href={report.url} />
                            </Fact>
                            <Fact label="Reason">{report.reason_label}</Fact>
                            <Fact label="Reporter">
                                {report.reporter ?? 'Anonymous'}
                            </Fact>
                            <Fact label="Received">
                                {dateFmt(report.created_at, true)}
                            </Fact>
                            <Fact label="Report ID">
                                <span className="font-mono">{report.id}</span>
                            </Fact>
                        </dl>
                        <p className="mt-4 text-small text-text-muted">
                            What the reporter wrote
                        </p>
                        <p className="mt-2 rounded-field bg-surface-subtle px-3.5 py-3 text-body break-words whitespace-pre-line text-text-body">
                            {report.details || 'Nothing added.'}
                        </p>
                    </Card>

                    <Card title="Review note">
                        <label>
                            <span className="sr-only">Review note</span>
                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                maxLength={1000}
                                rows={3}
                                placeholder="Add a note for the team (optional)"
                                className="w-full resize-y rounded-field border border-line-strong bg-surface px-3.5 py-3 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                            />
                        </label>
                        <p className="mt-2 text-caption text-text-muted">
                            Saved with the decision. The project owner does not
                            see it.
                        </p>
                    </Card>
                </div>

                <div className="flex min-w-0 flex-col gap-6">
                    <Card title="Reported project">
                        {project ? (
                            <dl>
                                <Fact label="Project">{project.name}</Fact>
                                {project.owner && (
                                    <Fact label="Owner">
                                        <Link
                                            href={`/admin/users/${project.owner.id}`}
                                            className="inline-flex items-center gap-2 hover:underline"
                                        >
                                            <Avatar
                                                initials={
                                                    project.owner.initials
                                                }
                                                size={24}
                                            />
                                            {project.owner.name}
                                        </Link>
                                    </Fact>
                                )}
                                <Fact label="Source">
                                    <Tag>
                                        {project.source === 'github'
                                            ? 'GitHub'
                                            : 'URL'}
                                    </Tag>
                                </Fact>
                                <Fact label="Status">
                                    <ProjectStatus state={project.state} />
                                </Fact>
                                <Fact label="Live address">
                                    <ExternalAddress href={project.live_url} />
                                </Fact>
                                <Fact label="Added">
                                    {dateFmt(project.created_at)}
                                </Fact>
                            </dl>
                        ) : (
                            <p className="text-small text-text-muted">
                                This address does not match a Venn project, so
                                there is nothing to take down.
                            </p>
                        )}
                    </Card>

                    {others.length > 0 && (
                        <Card title="Other reports">
                            <ul>
                                {others.map((o) => (
                                    <li
                                        key={o.id}
                                        className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0"
                                    >
                                        <Link
                                            href={`/admin/reports/${o.id}`}
                                            className="min-w-0 hover:underline"
                                        >
                                            <span className="block font-mono text-small font-semibold">
                                                {o.id}
                                            </span>
                                            <span className="block truncate text-caption text-text-muted">
                                                {o.reason_label},{' '}
                                                {dateFmt(o.created_at)}
                                            </span>
                                        </Link>
                                        <ReportStatusText status={o.status} />
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}
                </div>
            </div>

            {project && !closed && (
                <Dialog open={confirm} onOpenChange={setConfirm}>
                    <DialogContent className="max-w-[480px] gap-4 border-line bg-surface p-6">
                        <DialogTitle className="text-[20px] font-bold">
                            Take down {project.name}?
                        </DialogTitle>
                        <DialogDescription className="text-body text-text-body">
                            The project is suspended. Checks and deploys stop,
                            and its owner sees a notice on the project page. It
                            stays suspended until you restore it.
                        </DialogDescription>
                        <dl className="rounded-field bg-surface-subtle px-3.5 py-1">
                            <Fact label="Reason">{report.reason_label}</Fact>
                            <Fact label="Owner">
                                {project.owner?.name ?? 'Unknown'}
                            </Fact>
                            <Fact label="Report">
                                <span className="font-mono">{report.id}</span>
                            </Fact>
                        </dl>
                        <label className="flex items-center gap-2.5 text-body">
                            <input
                                type="checkbox"
                                checked={emailOwner}
                                onChange={(e) =>
                                    setEmailOwner(e.target.checked)
                                }
                                className="size-[18px] accent-[var(--venn-accent)]"
                            />
                            Email the owner about this decision
                        </label>
                        <div className="flex flex-wrap justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setConfirm(false)}
                                className={buttonClass}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                    act('take-down', {
                                        email_owner: emailOwner,
                                    })
                                }
                                className={dangerSolidClass}
                            >
                                Take down project
                            </button>
                        </div>
                    </DialogContent>
                </Dialog>
            )}
        </AdminLayout>
    );
}
