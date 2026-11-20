import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { Icon } from '@/components/venn/icon';
import { Switch } from '@/components/venn/switch';
import { alerts } from '@/data/alerts';
import { alertRules, notifyChannels, resolvedAlerts } from '@/data/incident';
import { projects } from '@/data/projects';
import VennAppLayout from '@/layouts/venn/app-layout';
import { useIncident } from '@/lib/mock-incident';
import { cn } from '@/lib/utils';

type Tab = 'all' | 'resolved';

/** W15 Alerts. `slug` diisi saat dibuka dari menu proyek. */
export default function Alerts({ slug }: { slug?: string }) {
    const project = slug ? projects.find((p) => p.slug === slug) : undefined;
    const { rolledBack, muted } = useIncident();
    const [tab, setTab] = useState<Tab>('all');
    const [notify, setNotify] = useState(() =>
        Object.fromEntries(notifyChannels.map((c) => [c.id, c.on])),
    );

    const openAlerts = rolledBack
        ? []
        : alerts.filter(
              (a) => a.open && (!project || a.project === project.slug),
          );

    const resolved = [
        ...(rolledBack
            ? [
                  {
                      title: 'Error rate above 4%',
                      project: 'invoice-desk',
                      environment: 'Production',
                      when: 'resolved just now',
                  },
              ]
            : []),
        ...resolvedAlerts,
    ].filter((r) => !project || r.project === project.slug);

    return (
        <VennAppLayout title="Alerts" project={project}>
            <Head title="Alerts" />

            <h1 className="text-[22px] font-bold">Alerts</h1>

            <div
                role="tablist"
                className="mt-4 flex gap-10 border-b border-line"
            >
                {(
                    [
                        ['all', 'All'],
                        ['resolved', 'Resolved'],
                    ] as [Tab, string][]
                ).map(([v, l]) => (
                    <button
                        key={v}
                        type="button"
                        role="tab"
                        aria-selected={tab === v}
                        onClick={() => setTab(v)}
                        className={cn(
                            '-mb-px border-b-2 pb-2 text-small transition-colors',
                            tab === v
                                ? 'border-brand font-semibold text-text-strong'
                                : 'border-transparent font-medium text-text-muted hover:text-text-strong',
                        )}
                    >
                        {l}
                    </button>
                ))}
            </div>

            <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_290px]">
                <div className="min-w-0">
                    {tab === 'all' &&
                        (openAlerts.length === 0 ? (
                            <div className="flex items-center gap-4 rounded-card border border-line bg-surface p-5">
                                <span className="flex size-9 items-center justify-center rounded-field bg-tag-new-bg text-tag-new-fg">
                                    <Icon name="check" size={18} />
                                </span>
                                <div>
                                    <p className="text-body font-semibold">
                                        No open alerts
                                    </p>
                                    <p className="text-caption text-text-muted">
                                        Every project is within its rules.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            openAlerts.map((a) => (
                                <div
                                    key={a.id}
                                    className="flex gap-6 rounded-card border border-danger-border bg-danger-surface p-[15px] sm:pr-[19px]"
                                >
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-field bg-danger-icon-bg text-danger">
                                        <Icon
                                            name={muted ? 'bellOff' : 'bell'}
                                            size={18}
                                        />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-3">
                                            <p className="text-body font-semibold">
                                                {a.title}
                                            </p>
                                            <span className="inline-flex h-[22px] shrink-0 items-center rounded-control bg-tag-fixed-bg px-2.5 text-caption font-semibold text-tag-fixed-fg">
                                                {muted ? 'Muted' : 'Open'}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-caption text-text-muted">
                                            {a.project} · Production · started{' '}
                                            {a.when}
                                        </p>
                                        <p className="mt-1 text-caption text-text-body">
                                            Error 5xx 4.2% · p95 612 ms · linked
                                            to deploy v1.8.2
                                        </p>
                                        <div className="mt-3 flex flex-wrap gap-3">
                                            <Link
                                                href={`/alerts/${a.id}`}
                                                className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90"
                                            >
                                                Open incident
                                            </Link>
                                            <Link
                                                href={`/alerts/${a.id}?rollback=1`}
                                                className="inline-flex h-8 items-center gap-2 rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                                            >
                                                <Icon
                                                    name="rollback"
                                                    size={14}
                                                />
                                                Roll back
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ))}

                    <h2
                        className={cn(
                            'text-body font-semibold',
                            tab === 'all' ? 'mt-6' : 'mt-0',
                        )}
                    >
                        Recently resolved
                    </h2>
                    <ul className="mt-3 overflow-hidden rounded-card border border-line bg-surface">
                        {resolved.length === 0 && (
                            <li className="p-5 text-small text-text-muted">
                                Nothing resolved recently.
                            </li>
                        )}
                        {resolved.map((r) => (
                            <li
                                key={r.title + r.project}
                                className="flex items-center gap-6 border-t border-line px-[15px] py-3 first:border-t-0"
                            >
                                <span className="flex size-[30px] shrink-0 items-center justify-center rounded-control bg-surface-muted text-success">
                                    <Icon name="check" size={16} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-body font-semibold">
                                        {r.title}
                                    </span>
                                    <span className="block truncate text-caption text-text-muted">
                                        {r.project} · {r.environment} · {r.when}
                                    </span>
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-caption font-medium text-text-body">
                                    <span className="size-[7px] rounded-full bg-success" />
                                    <span className="hidden sm:inline">
                                        Resolved
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                <aside className="flex flex-col gap-4">
                    <section className="rounded-card border border-line bg-surface">
                        <h2 className="border-b border-line px-4 py-3.5 text-small font-semibold">
                            Notify me on
                        </h2>
                        <ul className="flex flex-col gap-3 px-4 py-3.5">
                            {notifyChannels.map((c) => (
                                <li
                                    key={c.id}
                                    className="flex items-center justify-between text-caption font-medium"
                                >
                                    {c.label}
                                    <Switch
                                        label={`Notify on ${c.label}`}
                                        checked={!!notify[c.id]}
                                        onChange={(v) =>
                                            setNotify((n) => ({
                                                ...n,
                                                [c.id]: v,
                                            }))
                                        }
                                    />
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="rounded-card border border-line bg-surface">
                        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                            <h2 className="text-small font-semibold">Rules</h2>
                            <button
                                type="button"
                                className="inline-flex h-7 items-center rounded-control border border-line-strong bg-surface px-3 text-caption font-semibold hover:bg-surface-muted"
                            >
                                Edit
                            </button>
                        </div>
                        <ul className="flex flex-col gap-2.5 px-4 py-3.5">
                            {alertRules.map((r) => (
                                <li key={r.title}>
                                    <span className="block text-caption font-medium">
                                        {r.title}
                                    </span>
                                    <span className="block text-2xs text-text-muted">
                                        {r.when}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </aside>
            </div>
        </VennAppLayout>
    );
}
