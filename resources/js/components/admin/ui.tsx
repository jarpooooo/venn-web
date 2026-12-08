import { Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/venn/icon';
import { cn } from '@/lib/utils';
import type { AdminProjectState, Paged, ReportStatus } from '@/types/admin';

export const dateFmt = (iso: string | null | undefined, time = false) =>
    iso
        ? new Date(iso).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              ...(time
                  ? { hour: '2-digit', minute: '2-digit', hour12: false }
                  : {}),
              timeZone: 'UTC',
          })
        : 'Never';

const DOT = {
    ok: 'bg-success',
    warn: 'bg-uptime-degraded',
    bad: 'bg-danger',
    idle: 'bg-text-muted',
} as const;

export function Dot({ tone }: { tone: keyof typeof DOT }) {
    return (
        <span
            aria-hidden
            className={cn('size-2 shrink-0 rounded-full', DOT[tone])}
        />
    );
}

/** A dot and a word: colour is never the only signal. */
export function StatusText({
    tone,
    children,
}: {
    tone: keyof typeof DOT;
    children: React.ReactNode;
}) {
    return (
        <span className="inline-flex items-center gap-2 text-small whitespace-nowrap">
            <Dot tone={tone} />
            {children}
        </span>
    );
}

const PROJECT_STATE: Record<AdminProjectState, [string, keyof typeof DOT]> = {
    healthy: ['Healthy', 'ok'],
    degraded: ['Degraded', 'warn'],
    down: ['Down', 'bad'],
    building: ['Building', 'idle'],
    suspended: ['Suspended', 'bad'],
};

export function ProjectStatus({ state }: { state: AdminProjectState }) {
    const [label, tone] = PROJECT_STATE[state];

    return <StatusText tone={tone}>{label}</StatusText>;
}

export const REPORT_STATUS: Record<ReportStatus, [string, keyof typeof DOT]> = {
    received: ['Received', 'warn'],
    in_review: ['In review', 'idle'],
    dismissed: ['Dismissed', 'idle'],
    taken_down: ['Taken down', 'bad'],
};

export function ReportStatusText({ status }: { status: ReportStatus }) {
    const [label, tone] = REPORT_STATUS[status];

    return <StatusText tone={tone}>{label}</StatusText>;
}

export function Tag({ children }: { children: React.ReactNode }) {
    return (
        <span className="inline-flex rounded-control bg-chip-neutral px-2 py-0.5 text-caption font-semibold text-text-body">
            {children}
        </span>
    );
}

export function Avatar({
    initials,
    size = 28,
}: {
    initials: string;
    size?: number;
}) {
    return (
        <span
            aria-hidden
            style={{ width: size, height: size }}
            className="flex shrink-0 items-center justify-center rounded-full bg-chip-neutral text-2xs font-semibold text-text-body"
        >
            {initials}
        </span>
    );
}

export function ExternalAddress({
    href,
    label,
}: {
    href: string | null;
    label?: string;
}) {
    if (!href) {
        return <span className="text-text-muted">None</span>;
    }

    const shown = label ?? href.replace(/^https?:\/\//, '');

    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex max-w-full items-center gap-1 font-semibold hover:underline"
        >
            <span className="truncate">{shown}</span>
            <Icon name="external" size={12} className="text-text-muted" />
            <span className="sr-only">(opens in a new tab)</span>
        </a>
    );
}

/** Heading row used by every admin page. */
export function PageHeader({
    title,
    description,
    actions,
}: {
    title: React.ReactNode;
    description?: React.ReactNode;
    actions?: React.ReactNode;
}) {
    return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
                <h1 className="text-[26px] leading-8 font-bold tracking-[-0.02em] text-text-strong md:text-[30px] md:leading-9">
                    {title}
                </h1>
                {description && (
                    <p className="mt-1 max-w-[62ch] text-body text-text-muted">
                        {description}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}

export const buttonClass =
    'venn-press inline-flex h-9 items-center justify-center gap-1.5 rounded-field border border-line-strong bg-surface px-3.5 text-small font-semibold text-text-strong hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50';
export const dangerOutlineClass =
    'venn-press inline-flex h-9 items-center justify-center gap-1.5 rounded-field border border-danger-border bg-danger-surface px-3.5 text-small font-semibold text-danger hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50';
export const dangerSolidClass =
    'venn-press inline-flex h-9 items-center justify-center gap-1.5 rounded-field bg-danger px-3.5 text-small font-semibold text-brand-fg hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50';

/** Card with a title and a stack of label/value rows. */
export function Card({
    title,
    children,
    className,
}: {
    title: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section className={cn('surface-card p-5', className)}>
            <h2 className="text-[16px] font-semibold text-text-strong">
                {title}
            </h2>
            <div className="mt-3">{children}</div>
        </section>
    );
}

export function Fact({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-11 items-center justify-between gap-4 border-b border-line py-2.5 text-small last:border-b-0">
            <dt className="shrink-0 text-text-muted">{label}</dt>
            <dd className="min-w-0 text-right font-semibold break-words text-text-strong">
                {children}
            </dd>
        </div>
    );
}

/** Search box that updates the URL after a short pause; the server does the search. */
export function SearchBox({
    value,
    placeholder,
    path,
    params,
}: {
    value: string;
    placeholder: string;
    path: string;
    params: Record<string, string>;
}) {
    const [text, setText] = useState(value);
    const first = useRef(true);

    useEffect(() => {
        if (first.current) {
            first.current = false;

            return;
        }

        const t = setTimeout(
            () =>
                router.get(
                    path,
                    { ...params, q: text || undefined },
                    {
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                    },
                ),
            300,
        );

        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);

    return (
        <label className="relative block w-full sm:w-[380px]">
            <span className="sr-only">{placeholder}</span>
            <Icon
                name="search"
                size={16}
                className="absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted"
            />
            <input
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={placeholder}
                className="h-10 w-full rounded-field border border-line-strong bg-surface pr-3 pl-10 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
            />
        </label>
    );
}

/** One row of filter chips. The active one is filled; each is a link, so back/forward work. */
export function FilterChips({
    label,
    options,
    active,
    path,
    params,
    name,
}: {
    label: string;
    options: [value: string, text: string][];
    active: string;
    path: string;
    params: Record<string, string>;
    name: string;
}) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-2">
            {options.map(([value, text]) => (
                <Link
                    key={value}
                    href={path}
                    data={{ ...params, [name]: value, page: undefined }}
                    preserveScroll
                    aria-current={active === value ? 'true' : undefined}
                    className={cn(
                        'venn-press inline-flex h-8 items-center rounded-full border px-3 text-small font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        active === value
                            ? 'border-transparent bg-brand text-brand-fg'
                            : 'border-line-strong bg-surface text-text-body hover:bg-surface-muted',
                    )}
                >
                    {text}
                </Link>
            ))}
        </div>
    );
}

export function Pagination({
    meta,
    path,
    params,
    noun,
}: {
    meta: Paged<unknown>['meta'];
    path: string;
    params: Record<string, string>;
    noun: string;
}) {
    const go = (page: number) => ({
        ...params,
        page: page > 1 ? String(page) : undefined,
    });

    return (
        <nav
            aria-label="Pagination"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 text-small text-text-muted"
        >
            <p>
                {meta.total === 0
                    ? `No ${noun}`
                    : `Showing ${meta.from} to ${meta.to} of ${meta.total}`}
            </p>
            <div className="flex gap-2">
                <Link
                    href={path}
                    data={go(meta.page - 1)}
                    preserveScroll
                    aria-disabled={meta.page <= 1}
                    tabIndex={meta.page <= 1 ? -1 : undefined}
                    className={cn(
                        buttonClass,
                        meta.page <= 1 && 'pointer-events-none opacity-50',
                    )}
                >
                    Previous
                </Link>
                <Link
                    href={path}
                    data={go(meta.page + 1)}
                    preserveScroll
                    aria-disabled={meta.page >= meta.last_page}
                    tabIndex={meta.page >= meta.last_page ? -1 : undefined}
                    className={cn(
                        buttonClass,
                        meta.page >= meta.last_page &&
                            'pointer-events-none opacity-50',
                    )}
                >
                    Next
                </Link>
            </div>
        </nav>
    );
}

export function EmptyRow({ children }: { children: React.ReactNode }) {
    return (
        <div className="surface-card p-8 text-center text-small text-text-muted">
            {children}
        </div>
    );
}
