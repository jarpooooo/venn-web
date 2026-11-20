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
import { StatusDot } from '@/components/venn/status';
import { Switch } from '@/components/venn/switch';
import {
    alertRules,
    recentIncidents,
    uptimeRows,
    workspaceHealth,
    type DayState,
} from '@/data/workspace';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';

const RANGES = ['24h', '7d', '30d'] as const;
type Range = (typeof RANGES)[number];
const ENVS = ['All environments', 'Production', 'Staging'] as const;

const bar: Record<DayState, string> = {
    up: 'h-6 bg-uptime-up',
    degraded: 'h-3.5 bg-uptime-degraded',
    down: 'h-6 bg-danger',
    none: 'h-6 bg-surface-muted',
    partial: 'h-3 bg-uptime-up',
};

const dayLabel: Record<DayState, string> = {
    up: 'Up',
    degraded: 'Degraded',
    down: 'Alert',
    none: 'No data',
    partial: 'Up (partial day)',
};

/** W11c Monitoring, all projects. Mock data. TODO(real): /api/v1 checks + metrics. */
export default function Monitoring() {
    const [range, setRange] = useState<Range>('30d');
    const [env, setEnv] = useState<(typeof ENVS)[number]>('All environments');
    const [rules, setRules] = useState(alertRules);
    const rangeLabel =
        range === '24h'
            ? 'Last 24 hours'
            : range === '7d'
              ? 'Last 7 days'
              : 'Last 30 days';

    return (
        <VennAppLayout title="Monitoring">
            <Head title="Monitoring" />

            <div className="flex flex-wrap items-center gap-3">
                <div
                    role="radiogroup"
                    aria-label="Time range"
                    className="flex h-10 items-center gap-0.5 rounded-field border border-line-strong bg-surface p-0.5"
                >
                    {RANGES.map((r) => (
                        <button
                            key={r}
                            type="button"
                            role="radio"
                            aria-checked={range === r}
                            onClick={() => setRange(r)}
                            className={cn(
                                'h-[34px] w-[54px] rounded-control text-small',
                                range === r
                                    ? 'bg-surface-muted font-semibold text-text-strong'
                                    : 'font-medium text-text-body hover:bg-surface-subtle',
                            )}
                        >
                            {r}
                        </button>
                    ))}
                </div>

                <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex h-10 min-w-[184px] items-center justify-between gap-3 rounded-field border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted">
                        {env}
                        <Icon name="chev" size={14} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                        <DropdownMenuRadioGroup
                            value={env}
                            onValueChange={(v) => setEnv(v as typeof env)}
                        >
                            {ENVS.map((e) => (
                                <DropdownMenuRadioItem key={e} value={e}>
                                    {e}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15px] font-semibold">Uptime by project</h2>
                <p className="text-small text-text-muted">{workspaceHealth}</p>
            </div>

            <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
                <table className="w-full min-w-[900px] text-left">
                    <thead className="bg-surface-subtle text-caption text-text-muted">
                        <tr>
                            <th className="w-[230px] px-[19px] py-3 font-medium">
                                Project
                            </th>
                            <th className="px-0 py-3 font-medium">
                                {rangeLabel}
                            </th>
                            <th className="w-[120px] py-3 font-medium">
                                Uptime
                            </th>
                            <th className="w-[120px] py-3 font-medium">
                                Error rate
                            </th>
                            <th className="w-[120px] py-3 font-medium">p95</th>
                            <th className="w-[130px] py-3 font-medium">
                                Status
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {uptimeRows
                            .filter(
                                (r) =>
                                    env === 'All environments' ||
                                    (env === 'Staging') ===
                                        r.slug.startsWith('catatan'),
                            )
                            .map((r) => (
                                <tr
                                    key={r.slug}
                                    className="relative border-t border-line hover:bg-surface-subtle"
                                >
                                    <td className="px-[19px] py-3">
                                        <Link
                                            href={`/projects/${r.slug}`}
                                            className="block text-body font-semibold after:absolute after:inset-0"
                                        >
                                            {r.name}
                                        </Link>
                                        <span className="block text-caption text-text-muted">
                                            {r.sub}
                                        </span>
                                    </td>
                                    <td className="pr-6">
                                        <div className="flex h-6 items-end gap-[3px]">
                                            {r.days.map((d, i) => (
                                                <span
                                                    key={i}
                                                    title={`${30 - i} days ago: ${dayLabel[d]}`}
                                                    className={cn(
                                                        'w-2 rounded-[2px]',
                                                        bar[d],
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    </td>
                                    <td className="text-body font-medium">
                                        {r.uptime ?? (
                                            <>
                                                —
                                                <span className="block text-caption font-normal text-text-muted">
                                                    Not enough data
                                                </span>
                                            </>
                                        )}
                                    </td>
                                    <td
                                        className={cn(
                                            'text-body',
                                            r.errorHigh
                                                ? 'text-danger'
                                                : 'text-text-body',
                                        )}
                                    >
                                        {r.errorRate}
                                    </td>
                                    <td className="text-body text-text-body">
                                        {r.p95}
                                    </td>
                                    <td>
                                        <StatusDot status={r.status} />
                                    </td>
                                </tr>
                            ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-caption text-text-muted">
                <ul className="flex flex-wrap items-end gap-x-5 gap-y-2">
                    {(['up', 'degraded', 'down', 'none'] as DayState[]).map(
                        (d) => (
                            <li key={d} className="flex items-end gap-1.5">
                                <span
                                    className={cn(
                                        'w-2 rounded-[2px]',
                                        d === 'degraded' ? 'h-[7px]' : 'h-3',
                                        bar[d].split(' ')[1],
                                    )}
                                />
                                {dayLabel[d]}
                            </li>
                        ),
                    )}
                </ul>
                <span>30 days ago → today</span>
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">
                <section className="rounded-card border border-line bg-surface px-[19px] pt-4 pb-2">
                    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-4">
                        <h2 className="text-[15px] font-semibold">
                            Alert rules
                        </h2>
                        <span className="text-small text-text-muted">
                            Applies to all projects
                        </span>
                    </div>
                    <ul>
                        {rules.map((rule) => (
                            <li
                                key={rule.id}
                                className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
                            >
                                <span>
                                    <span className="block text-body font-medium">
                                        {rule.title}
                                    </span>
                                    <span className="block text-caption text-text-muted">
                                        {rule.via}
                                    </span>
                                </span>
                                <Switch
                                    label={rule.title}
                                    checked={rule.on}
                                    onChange={(on) =>
                                        setRules((rs) =>
                                            rs.map((x) =>
                                                x.id === rule.id
                                                    ? { ...x, on }
                                                    : x,
                                            ),
                                        )
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="rounded-card border border-line bg-surface px-[19px] pt-4 pb-4">
                    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-4">
                        <h2 className="text-[15px] font-semibold">Incidents</h2>
                        <span className="text-small text-text-muted">
                            Last 30 days · {recentIncidents.length}
                        </span>
                    </div>
                    <ul>
                        {recentIncidents.map((inc) => (
                            <li
                                key={inc.id}
                                className="relative flex items-center justify-between gap-4 border-b border-line py-3"
                            >
                                <span>
                                    <Link
                                        href={
                                            inc.open
                                                ? '/alerts/alert_1'
                                                : '/alerts'
                                        }
                                        className="block text-body font-medium after:absolute after:inset-0 hover:underline"
                                    >
                                        {inc.title}
                                    </Link>
                                    <span className="block text-caption text-text-muted">
                                        {inc.sub}
                                    </span>
                                </span>
                                <span
                                    className={cn(
                                        'rounded-control px-2 py-[3px] text-caption font-semibold',
                                        inc.open
                                            ? 'bg-danger-surface text-tag-fixed-fg'
                                            : 'bg-surface-muted text-text-body',
                                    )}
                                >
                                    {inc.open ? 'Open' : 'Resolved'}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-4 text-caption text-text-muted">
                        Rolled back or fixed incidents stay here for 90 days.
                    </p>
                </section>
            </div>
        </VennAppLayout>
    );
}
