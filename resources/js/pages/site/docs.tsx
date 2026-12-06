import { Link, router } from '@inertiajs/react';
import { Seo } from '@/components/venn/seo';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/venn/icon';
import {
    DEFAULT_DOC,
    docOrder,
    docTracks,
    findDoc,
    type DocBlock,
    type DocLine,
    type DocSection,
    type DocTrack,
} from '@/data/docs';
import { useClipboard } from '@/hooks/use-clipboard';
import { cn } from '@/lib/utils';

const docHref = (slug: string) => `/docs/${slug}`;

export default function Docs({ slug = DEFAULT_DOC }: { slug?: string }) {
    const page = findDoc(slug) ?? findDoc(DEFAULT_DOC)!;
    const order = docOrder.filter((p) => p.track === page.track);
    const index = order.findIndex((p) => p.slug === page.slug);
    const prev = index > 0 ? order[index - 1] : null;
    const next = index < order.length - 1 ? order[index + 1] : null;
    const sections = page.sections ?? [];
    const activeId = useScrollSpy(sections.map((s) => s.id));

    return (
        <>
            <Seo
                title={`${page.title} (${docTracks[page.track].label}) · Docs`}
                description={
                    page.lead ??
                    `${page.title} in the Venn ${docTracks[page.track].label} docs.`
                }
            />
            <div className="mx-auto w-full max-w-site px-4 pt-8 pb-20 md:px-6 lg:pt-16 xl:px-0">
                <div className="lg:grid lg:grid-cols-[272px_1fr_152px] lg:gap-0">
                    <Sidebar current={page.slug} track={page.track} />

                    <article
                        key={page.slug}
                        className="venn-page min-w-0 lg:border-l lg:border-line lg:pr-12 lg:pl-12"
                    >
                        <p className="text-small text-text-muted">
                            {docTracks[page.track].label}
                            <span className="mx-2">/</span>
                            {page.group}
                            <span className="mx-2">/</span>
                            {page.title}
                        </p>
                        <h1 className="mt-5 font-display text-[36px] leading-tight font-bold tracking-[-0.88px] text-text-strong md:text-[44px]">
                            {page.title}
                        </h1>

                        {sections.length > 0 ? (
                            <>
                                <p className="mt-4 max-w-[680px] text-lead text-text-body">
                                    {page.lead}
                                </p>
                                <div className="mt-10 max-w-[680px] border-t border-line">
                                    {sections.map((s, i) => (
                                        <Section
                                            key={s.id}
                                            section={s}
                                            no={i + 1}
                                        />
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="mt-6 max-w-[680px] rounded-card border border-dashed border-line-strong bg-surface-subtle p-6">
                                <p className="text-nav font-semibold text-text-strong">
                                    This page is still being written.
                                </p>
                                <p className="mt-2 text-nav leading-6 text-text-muted">
                                    Start with{' '}
                                    <Link
                                        href={docHref(DEFAULT_DOC)}
                                        className="font-semibold text-success hover:underline"
                                    >
                                        Your first project
                                    </Link>{' '}
                                    for the full walkthrough.
                                </p>
                            </div>
                        )}

                        <nav
                            aria-label="Pagination"
                            className="mt-12 grid max-w-[680px] gap-4 border-t border-line pt-8 sm:grid-cols-2"
                        >
                            {prev ? (
                                <Link
                                    href={docHref(prev.slug)}
                                    className="rounded-card border border-line-strong px-5 py-5 hover:bg-surface-muted"
                                >
                                    <span className="block text-small text-text-muted">
                                        Previous
                                    </span>
                                    <span className="mt-1.5 block text-[16px] font-semibold text-text-strong">
                                        ← {prev.title}
                                    </span>
                                </Link>
                            ) : (
                                <span />
                            )}
                            {next && (
                                <Link
                                    href={docHref(next.slug)}
                                    className="rounded-card border border-line-strong px-5 py-5 text-right hover:bg-surface-muted"
                                >
                                    <span className="block text-small text-text-muted">
                                        Next
                                    </span>
                                    <span className="mt-1.5 block text-[16px] font-semibold text-text-strong">
                                        {next.title} →
                                    </span>
                                </Link>
                            )}
                        </nav>
                    </article>

                    <aside className="hidden lg:block">
                        <div className="sticky top-24">
                            {sections.length > 0 && (
                                <>
                                    <p className="text-small font-semibold text-text-strong">
                                        On this page
                                    </p>
                                    <ul className="mt-4 border-l border-line">
                                        {sections.map((s) => (
                                            <li key={s.id}>
                                                <a
                                                    href={`#${s.id}`}
                                                    className={cn(
                                                        '-ml-px block border-l-2 py-[7px] pl-4 text-small transition-colors',
                                                        activeId === s.id
                                                            ? 'border-success font-medium text-success'
                                                            : 'border-transparent text-text-muted hover:text-text-strong',
                                                    )}
                                                >
                                                    {s.title}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                            <a
                                href="#"
                                className="mt-8 block text-small text-text-muted hover:text-text-strong"
                            >
                                Edit this page
                            </a>
                        </div>
                    </aside>
                </div>
            </div>
        </>
    );
}

/* ---------- Sidebar + search ---------- */

function Sidebar({ current, track }: { current: string; track: DocTrack }) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const isMac = useIsMac();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen(true);
                inputRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const q = query.trim().toLowerCase();
    const groups = useMemo(
        () =>
            docTracks[track].groups
                .map((g) => ({
                    ...g,
                    pages: g.pages.filter((p) =>
                        p.title.toLowerCase().includes(q),
                    ),
                }))
                .filter((g) => g.pages.length > 0),
        [q, track],
    );
    const currentTitle = docOrder.find((p) => p.slug === current)?.title;

    return (
        <div className="mb-8 lg:mb-0 lg:pr-10">
            <div className="lg:sticky lg:top-24">
                <div
                    role="tablist"
                    aria-label="Docs"
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                            e.preventDefault();
                            const to: DocTrack =
                                track === 'app' ? 'web' : 'app';
                            router.visit(docHref(docTracks[to].home));
                        }
                    }}
                    className="mb-4 grid grid-cols-2 gap-1 rounded-field bg-surface-muted p-1"
                >
                    {(Object.keys(docTracks) as DocTrack[]).map((t) => (
                        <Link
                            key={t}
                            href={docHref(docTracks[t].home)}
                            role="tab"
                            aria-selected={track === t}
                            tabIndex={track === t ? 0 : -1}
                            preserveScroll={false}
                            className={cn(
                                'flex h-9 items-center justify-center rounded-control text-body font-semibold transition-all',
                                track === t
                                    ? 'bg-surface text-text-strong shadow-card'
                                    : 'text-text-muted hover:text-text-strong',
                            )}
                        >
                            {docTracks[t].label}
                        </Link>
                    ))}
                </div>
                <p className="mb-4 text-small text-text-muted">
                    {docTracks[track].blurb}
                </p>
                <label className="relative block">
                    <span className="sr-only">Search docs</span>
                    <Icon
                        name="search"
                        size={16}
                        className="absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted"
                    />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setOpen(true);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                                setQuery('');
                                inputRef.current?.blur();
                            }
                        }}
                        placeholder="Search docs"
                        className="h-10 w-full rounded-field border border-line-strong bg-surface pr-12 pl-10 text-body text-text-strong placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-sans text-caption font-medium text-text-muted">
                        {isMac ? '⌘K' : 'Ctrl K'}
                    </kbd>
                </label>

                <button
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    aria-expanded={open}
                    className="mt-3 flex w-full items-center justify-between rounded-field border border-line px-3.5 py-2.5 text-body font-semibold text-text-strong lg:hidden"
                >
                    {currentTitle}
                    <Icon
                        name="chev"
                        size={16}
                        className={cn(
                            'transition-transform',
                            open && 'rotate-180',
                        )}
                    />
                </button>

                <nav
                    aria-label="Docs"
                    className={cn('mt-6 lg:block', open ? 'block' : 'hidden')}
                >
                    {groups.length === 0 && (
                        <p className="px-3 text-body text-text-muted">
                            No pages match “{query}”.
                        </p>
                    )}
                    {groups.map((g) => (
                        <div key={g.title} className="mb-6">
                            <p className="text-small font-semibold text-text-strong">
                                {g.title}
                            </p>
                            <ul className="mt-2 -ml-3 flex flex-col gap-0.5">
                                {g.pages.map((p) => (
                                    <li key={p.slug}>
                                        <Link
                                            href={docHref(p.slug)}
                                            preserveScroll={false}
                                            aria-current={
                                                p.slug === current
                                                    ? 'page'
                                                    : undefined
                                            }
                                            className={cn(
                                                'block rounded-control px-3 py-[7px] text-body transition-colors',
                                                p.slug === current
                                                    ? 'bg-surface-muted font-semibold text-text-strong'
                                                    : 'text-text-body hover:text-text-strong',
                                            )}
                                        >
                                            {p.title}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </nav>
            </div>
        </div>
    );
}

/* ---------- Content ---------- */

function Section({ section: s, no }: { section: DocSection; no: number }) {
    return (
        <section id={s.id} className="scroll-mt-24 pt-11">
            <h2 className="flex items-baseline gap-4 font-display text-[24px] font-semibold text-text-strong md:text-[26px]">
                {s.numbered && (
                    <span className="font-mono text-small font-medium text-success">
                        {String(no).padStart(2, '0')}
                    </span>
                )}
                {s.title}
            </h2>
            <div className="mt-3 flex flex-col gap-5">
                {s.blocks.map((b, i) => (
                    <Block key={i} block={b} />
                ))}
            </div>
        </section>
    );
}

function Block({ block: b }: { block: DocBlock }) {
    if (b.type === 'p') {
        return (
            <p className="text-[16px] leading-[26px] text-text-body">
                {b.text}
            </p>
        );
    }

    if (b.type === 'note') {
        return (
            <div className="rounded-card border border-note-border bg-tag-new-bg px-5 py-4 text-body text-tag-new-fg">
                <p className="font-semibold">{b.title}</p>
                <p className="mt-1.5 leading-[22px]">{b.text}</p>
            </div>
        );
    }

    if (b.type === 'links') {
        return (
            <ul className="flex flex-col gap-2">
                {b.items.map((l) => (
                    <li key={l.slug}>
                        <Link
                            href={docHref(l.slug)}
                            className="inline-flex items-center gap-1.5 text-[16px] font-semibold text-success hover:underline"
                        >
                            {l.label}
                            <Icon name="arrowR" size={16} />
                        </Link>
                    </li>
                ))}
            </ul>
        );
    }

    return <CodeBlock title={b.title} lines={b.lines} />;
}

function CodeBlock({ title, lines }: { title: string; lines: DocLine[] }) {
    const [copiedText, copy] = useClipboard();
    const commands = lines
        .filter((l) => l.kind === 'cmd')
        .map((l) => l.text)
        .join('\n');
    const copied = copiedText === commands;

    return (
        <div className="overflow-hidden rounded-card border border-line bg-surface-subtle">
            <div className="flex h-9 items-center justify-between border-b border-line px-5">
                <span className="font-mono text-caption text-text-muted">
                    {title}
                </span>
                <button
                    type="button"
                    onClick={() => void copy(commands)}
                    className="inline-flex items-center gap-1 text-caption font-medium text-text-muted hover:text-text-strong"
                >
                    {copied && <Icon name="check" size={12} />}
                    {copied ? 'Copied' : 'Copy'}
                </button>
            </div>
            <pre className="overflow-x-auto px-5 py-4 font-mono text-body leading-6">
                {lines.map((l, i) => (
                    <div key={i} className="flex gap-2 whitespace-pre">
                        {l.kind === 'cmd' && (
                            <>
                                <span className="text-text-muted">$</span>
                                <span className="text-text-strong">
                                    {l.text}
                                </span>
                            </>
                        )}
                        {l.kind === 'ok' && (
                            <>
                                <span className="text-success">✓</span>
                                <span className="text-text-body">{l.text}</span>
                            </>
                        )}
                        {l.kind === 'out' && (
                            <span className="text-text-body">{l.text}</span>
                        )}
                    </div>
                ))}
            </pre>
        </div>
    );
}

/* ---------- hooks ---------- */

function useScrollSpy(ids: string[]) {
    const [active, setActive] = useState(ids[0]);
    const key = ids.join(',');

    useEffect(() => {
        const list = key ? key.split(',') : [];
        setActive(list[0]);

        if (list.length === 0) {
            return;
        }

        const onScroll = () => {
            let current = list[0];

            for (const id of list) {
                const el = document.getElementById(id);

                if (el && el.getBoundingClientRect().top < 140) {
                    current = id;
                }
            }

            const atBottom =
                window.innerHeight + window.scrollY >=
                document.body.scrollHeight - 4;
            setActive(atBottom ? list[list.length - 1] : current);
        };

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, [key]);

    return active;
}

function useIsMac() {
    const [mac, setMac] = useState(true);

    useEffect(() => {
        setMac(/mac|iphone|ipad/i.test(navigator.userAgent));
    }, []);

    return mac;
}
