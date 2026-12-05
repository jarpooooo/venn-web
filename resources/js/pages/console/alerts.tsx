import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { Icon } from '@/components/venn/icon';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';
import {
    ago,
    type ConsoleIncident,
    type ConsoleProject,
} from '@/types/console';

type Tab = 'open' | 'resolved';

/** W15 Alerts: workspace (/alerts) or one project (/projects/{id}/alerts). Real incidents. */
export default function Alerts({
    incidents,
    project,
}: {
    incidents: ConsoleIncident[];
    project: ConsoleProject | null;
}) {
    const [tab, setTab] = useState<Tab>('open');
    const open = incidents.filter((i) => i.status !== 'resolved');
    const resolved = incidents.filter((i) => i.status === 'resolved');
    const shown = tab === 'open' ? open : resolved;

    return (
        <VennAppLayout title="Alerts" project={project ?? undefined}>
            <Head title={project ? `${project.name} · Alerts` : 'Alerts'} />

            <div
                role="tablist"
                aria-label="Alerts"
                className="flex gap-1 border-b border-line"
            >
                {(['open', 'resolved'] as Tab[]).map((t) => (
                    <button
                        key={t}
                        type="button"
                        role="tab"
                        aria-selected={tab === t}
                        onClick={() => setTab(t)}
                        className={cn(
                            '-mb-px border-b-2 px-3 py-2.5 text-body font-semibold',
                            tab === t
                                ? 'border-brand text-text-strong'
                                : 'border-transparent text-text-muted hover:text-text-strong',
                        )}
                    >
                        {t === 'open'
                            ? `Open · ${open.length}`
                            : `Resolved · ${resolved.length}`}
                    </button>
                ))}
            </div>

            {shown.length === 0 ? (
                <div className="mt-6 rounded-card border border-line bg-surface p-8 text-center">
                    <span className="mx-auto flex size-10 items-center justify-center rounded-field bg-tag-new-bg text-tag-new-fg">
                        <Icon name="check" size={18} />
                    </span>
                    <p className="mt-3 text-body font-semibold">
                        {tab === 'open'
                            ? 'No open alerts'
                            : 'No resolved alerts yet'}
                    </p>
                    <p className="mx-auto mt-1 max-w-[420px] text-small text-text-muted">
                        Alerts show up here when a project fails its checks
                        several times in a row. Automatic checks are not running
                        yet.
                    </p>
                </div>
            ) : (
                <ul className="mt-5 flex flex-col gap-3">
                    {shown.map((i) => (
                        <li key={i.id}>
                            <Link
                                href={`/alerts/${i.id}`}
                                className={cn(
                                    'flex items-center gap-5 rounded-card border p-[15px] transition-colors',
                                    i.status === 'resolved'
                                        ? 'border-line bg-surface hover:border-line-strong'
                                        : 'border-danger-border bg-danger-surface',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex size-9 shrink-0 items-center justify-center rounded-field',
                                        i.status === 'resolved'
                                            ? 'bg-surface-muted text-text-body'
                                            : 'bg-danger-icon-bg text-danger',
                                    )}
                                >
                                    <Icon
                                        name={
                                            i.status === 'resolved'
                                                ? 'check'
                                                : 'bell'
                                        }
                                        size={18}
                                    />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-body font-semibold">
                                        {i.title}
                                    </span>
                                    <span className="block text-caption text-text-muted">
                                        {i.project?.name} · started{' '}
                                        {ago(i.started_at)}
                                        {i.status === 'acknowledged' &&
                                            ' · acknowledged'}
                                        {i.resolved_at &&
                                            ` · resolved ${ago(i.resolved_at)}`}
                                    </span>
                                </span>
                                <Icon
                                    name="chevR"
                                    size={16}
                                    className="text-text-muted"
                                />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </VennAppLayout>
    );
}
