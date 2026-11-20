import { Head, Link, usePage } from '@inertiajs/react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Icon } from '@/components/venn/icon';
import {
    initialLogs,
    logDetails,
    nextLog,
    type LogLevel,
    type LogLine,
} from '@/data/project-logs';
import { projects } from '@/data/projects';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';

type Level = 'all' | LogLevel;

const levels: [Level, string][] = [
    ['all', 'All'],
    ['INFO', 'Info'],
    ['WARN', 'Warn'],
    ['ERROR', 'Error'],
];

const levelColor: Record<LogLevel, string> = {
    INFO: 'text-text-muted',
    WARN: 'text-log-warn',
    ERROR: 'text-danger',
};

const btn =
    'inline-flex h-10 items-center gap-6 rounded-control border border-line-strong bg-surface px-3.5 text-small font-semibold hover:bg-surface-muted';

/** W14 Logs. */
export default function ProjectLogs({ slug }: { slug: string }) {
    const project = projects.find((p) => p.slug === slug);
    const { url } = usePage();
    const deploy =
        new URLSearchParams(url.split('?')[1] ?? '').get('deploy') ??
        project?.version ??
        '';

    const [lines, setLines] = useState<LogLine[]>(initialLogs);
    const [query, setQuery] = useState('');
    const [level, setLevel] = useState<Level>('all');
    const [range, setRange] = useState('Last hour');
    const [env, setEnv] = useState('Production');
    const [live, setLive] = useState(true);
    const [open, setOpen] = useState<number | null>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const stick = useRef(true);

    // "/" fokus ke search
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement).tagName;

            if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
                e.preventDefault();
                searchRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    // Live: tambah baris tiap 1.5 detik
    useEffect(() => {
        if (!live) {
            return;
        }

        const id = window.setInterval(() => {
            setLines((l) => [...l.slice(-300), nextLog(l[l.length - 1])]);
        }, 1500);

        return () => window.clearInterval(id);
    }, [live]);

    // Ikuti baris terbaru selama user ada di bawah
    useEffect(() => {
        const el = panelRef.current;

        if (el && stick.current) {
            el.scrollTop = el.scrollHeight;
        }
    }, [lines]);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();

        return lines.filter(
            (l) =>
                (level === 'all' || l.level === level) &&
                (!q || l.message.toLowerCase().includes(q)),
        );
    }, [lines, query, level]);

    if (!project) {
        return (
            <VennAppLayout title="Project not found">
                <p className="py-20 text-center text-body text-text-muted">
                    No project called “{slug}”.{' '}
                    <Link
                        href="/projects"
                        className="font-semibold text-success"
                    >
                        Back to projects
                    </Link>
                </p>
            </VennAppLayout>
        );
    }

    const errors = shown.filter((l) => l.level === 'ERROR').length;

    return (
        <VennAppLayout title="Logs" project={project}>
            <Head title={`${project.name} · Logs`} />

            <div className="flex flex-wrap items-center gap-3">
                <label className="relative min-w-[200px] flex-1 lg:max-w-[352px]">
                    <span className="sr-only">Search logs</span>
                    <Icon
                        name="search"
                        size={16}
                        className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted"
                    />
                    <input
                        ref={searchRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
                        placeholder="Search logs"
                        className="h-10 w-full rounded-field border border-line bg-surface pr-12 pl-11 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    <kbd className="pointer-events-none absolute top-1/2 right-2 flex h-6 w-[30px] -translate-y-1/2 items-center justify-center rounded-control border border-line-strong font-sans text-caption text-text-muted">
                        /
                    </kbd>
                </label>

                <div
                    role="radiogroup"
                    aria-label="Level"
                    className="flex h-10 items-center rounded-field border border-line bg-surface p-1"
                >
                    {levels.map(([v, l]) => (
                        <button
                            key={v}
                            type="button"
                            role="radio"
                            aria-checked={level === v}
                            onClick={() => setLevel(v)}
                            className={cn(
                                'h-8 rounded-control px-3.5 text-small transition-colors',
                                level === v
                                    ? 'bg-selected font-semibold text-text-strong'
                                    : 'font-medium text-text-muted hover:text-text-strong',
                            )}
                        >
                            {l}
                        </button>
                    ))}
                </div>

                <Menu
                    value={range}
                    onChange={setRange}
                    options={[
                        'Last 15 minutes',
                        'Last hour',
                        'Last 24 hours',
                        'Last 7 days',
                    ]}
                />
                <Menu
                    value={env}
                    onChange={setEnv}
                    options={['Production', 'Staging', 'Local']}
                />

                <button
                    type="button"
                    onClick={() => setLive((v) => !v)}
                    aria-pressed={live}
                    className="ml-auto inline-flex h-10 items-center gap-2.5 rounded-[20px] border border-line bg-surface px-5 text-body font-semibold hover:bg-surface-muted"
                >
                    <span className="relative flex size-2">
                        {live && (
                            <span className="absolute inset-0 animate-ping rounded-full bg-success" />
                        )}
                        <span
                            className={cn(
                                'relative size-2 rounded-full',
                                live ? 'bg-success' : 'bg-text-muted',
                            )}
                        />
                    </span>
                    {live ? 'Live' : 'Paused'}
                </button>
            </div>

            {deploy && (
                <p className="mt-3 text-caption text-text-muted">
                    {env} · deploy <span className="font-mono">{deploy}</span> ·{' '}
                    {range.toLowerCase()} · {shown.length} lines
                    {errors > 0 && <>, {errors} errors</>}
                </p>
            )}

            <div className="mt-3 overflow-hidden rounded-card border border-line bg-surface">
                <div className="grid grid-cols-[62px_44px_1fr] gap-x-2.5 border-b border-line bg-surface-subtle px-3 py-2.5 text-caption font-medium text-text-muted sm:grid-cols-[110px_80px_1fr] sm:gap-x-3 sm:px-[19px]">
                    <span>Time</span>
                    <span>Level</span>
                    <span>Message</span>
                </div>
                <div
                    ref={panelRef}
                    onScroll={(e) => {
                        const el = e.currentTarget;
                        stick.current =
                            el.scrollHeight - el.scrollTop - el.clientHeight <
                            24;
                    }}
                    role="log"
                    aria-live={live ? 'polite' : 'off'}
                    className="h-[calc(100svh-260px)] min-h-[320px] overflow-y-auto pb-4 font-mono text-caption"
                >
                    {shown.length === 0 && (
                        <p className="px-5 py-10 text-center font-sans text-small text-text-muted">
                            No log lines match.
                        </p>
                    )}
                    {shown.map((l) => (
                        <Fragment key={l.id}>
                            <button
                                type="button"
                                onClick={() =>
                                    setOpen(open === l.id ? null : l.id)
                                }
                                aria-expanded={open === l.id}
                                className={cn(
                                    'grid w-full grid-cols-[62px_44px_1fr] gap-x-2.5 px-3 py-[6px] text-left hover:bg-surface-subtle sm:grid-cols-[110px_80px_1fr] sm:gap-x-3 sm:px-[19px]',
                                    l.level === 'ERROR' &&
                                        'bg-danger-surface hover:bg-danger-surface',
                                    open === l.id &&
                                        'ring-1 ring-line-strong ring-inset',
                                )}
                            >
                                <span className="text-text-muted">
                                    {l.time}
                                </span>
                                <span className={levelColor[l.level]}>
                                    {l.level}
                                </span>
                                <span className="[overflow-wrap:anywhere] text-text-body sm:truncate">
                                    {l.message}
                                </span>
                            </button>
                            {open === l.id && (
                                <Details line={l} deploy={deploy} />
                            )}
                        </Fragment>
                    ))}
                </div>
            </div>
        </VennAppLayout>
    );
}

function Details({ line, deploy }: { line: LogLine; deploy: string }) {
    const json = JSON.stringify(logDetails(line, deploy), null, 2);

    return (
        <div className="border-y border-line bg-surface-subtle px-[19px] py-3">
            <div className="flex items-start justify-between gap-4">
                <pre className="overflow-x-auto text-caption leading-5 text-text-body">
                    {json}
                </pre>
                <button
                    type="button"
                    onClick={() => {
                        void navigator.clipboard?.writeText(json);
                        toast.success('Log line copied');
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-control border border-line-strong bg-surface px-2.5 py-1 font-sans text-caption font-semibold hover:bg-surface-muted"
                >
                    <Icon name="copy" size={12} />
                    Copy
                </button>
            </div>
        </div>
    );
}

function Menu({
    value,
    onChange,
    options,
}: {
    value: string;
    onChange: (v: string) => void;
    options: string[];
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger className={btn}>
                {value}
                <Icon name="chev" size={12} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
                <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
                    {options.map((o) => (
                        <DropdownMenuRadioItem key={o} value={o}>
                            {o}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
