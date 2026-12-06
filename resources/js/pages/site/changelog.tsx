import { usePage } from '@inertiajs/react';
import { Seo } from '@/components/venn/seo';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Icon } from '@/components/venn/icon';
import { ThemedImage } from '@/components/venn/themed-image';
import {
    olderReleases,
    releases,
    webReleases,
    type ChangeTag,
    type Release,
} from '@/data/changelog';
import { cn } from '@/lib/utils';

const container = 'mx-auto w-full max-w-site px-4 md:px-6 xl:px-0';

const tagStyle: Record<ChangeTag, string> = {
    New: 'bg-tag-new-bg text-tag-new-fg',
    Improved: 'bg-tag-improved-bg text-tag-improved-fg',
    Fixed: 'bg-tag-fixed-bg text-tag-fixed-fg',
};

type Tab = 'app' | 'web';

const tabs: { id: Tab; label: string; blurb: string }[] = [
    {
        id: 'app',
        label: 'App',
        blurb: 'Updates to the Venn desktop app.',
    },
    {
        id: 'web',
        label: 'Web',
        blurb: 'Updates to the website and the dashboard, newest first.',
    },
];

export default function Changelog() {
    const { url } = usePage();
    const [tab, setTab] = useState<Tab>(
        new URLSearchParams(url.split('?')[1] ?? '').get('tab') === 'web'
            ? 'web'
            : 'app',
    );
    const [showOlder, setShowOlder] = useState(false);
    const appList = showOlder ? [...releases, ...olderReleases] : releases;
    const list = tab === 'web' ? webReleases : appList;
    const active = tabs.find((t) => t.id === tab) ?? tabs[0];

    const pick = (next: Tab) => {
        setTab(next);

        try {
            const q = new URLSearchParams(window.location.search);
            if (next === 'web') {
                q.set('tab', 'web');
            } else {
                q.delete('tab');
            }

            const qs = q.toString();
            window.history.replaceState(
                window.history.state,
                '',
                window.location.pathname + (qs ? `?${qs}` : ''),
            );
        } catch {
            // The tab still works without a shareable URL.
        }
    };

    const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') {
            return;
        }

        e.preventDefault();
        const next: Tab = tab === 'app' ? 'web' : 'app';
        pick(next);
        document.getElementById(`tab-${next}`)?.focus();
    };

    return (
        <>
            <Seo
                title="Changelog"
                description="New features, improvements and fixes in the Venn app and the website."
            />
            <div className="overflow-x-clip">
                <Header />

                <div className={cn(container, 'pb-12')}>
                    <div
                        role="tablist"
                        aria-label="Changelog"
                        onKeyDown={onKey}
                        className="flex gap-1 border-b border-line"
                    >
                        {tabs.map((t) => (
                            <button
                                key={t.id}
                                id={`tab-${t.id}`}
                                type="button"
                                role="tab"
                                aria-selected={tab === t.id}
                                aria-controls="changelog-panel"
                                tabIndex={tab === t.id ? 0 : -1}
                                onClick={() => pick(t.id)}
                                className={cn(
                                    '-mb-px h-12 border-b-2 px-5 text-nav font-semibold transition-colors',
                                    tab === t.id
                                        ? 'border-text-strong text-text-strong'
                                        : 'border-transparent text-text-muted hover:text-text-strong',
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div
                        key={tab}
                        id="changelog-panel"
                        role="tabpanel"
                        aria-labelledby={`tab-${tab}`}
                        className="venn-page"
                    >
                        <p className="py-5 text-small text-text-muted">
                            {active.blurb}
                        </p>

                        {list.map((r, i) => (
                            <ReleaseEntry
                                key={r.version}
                                release={r}
                                fresh={tab === 'app' && i >= releases.length}
                            />
                        ))}

                        {tab === 'app' && !showOlder && (
                            <div className="border-t border-line pt-12 md:pl-[280px]">
                                <button
                                    type="button"
                                    onClick={() => setShowOlder(true)}
                                    className="inline-flex h-12 items-center rounded-card border border-line-strong bg-surface px-5 text-nav font-semibold text-text-strong hover:bg-surface-muted"
                                >
                                    Load older updates
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

/* ---------- Header + subscribe ---------- */

function Header() {
    const [email, setEmail] = useState('');
    const [state, setState] = useState<'idle' | 'error' | 'done'>('idle');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
        setState(ok ? 'done' : 'error');
    };

    return (
        <section className="relative">
            <img
                src="/img/Untitled/logo-1.svg"
                alt=""
                aria-hidden
                className="pointer-events-none absolute top-[24px] left-1/2 hidden h-[260px] w-auto translate-x-[370px] select-none lg:block"
            />
            <div
                className={cn(
                    container,
                    'relative pt-12 pb-[60px] lg:pt-[68px]',
                )}
            >
                <h1 className="font-display text-[40px] leading-tight font-bold tracking-[-1.12px] text-text-strong md:text-[56px]">
                    Changelog
                </h1>
                <p className="mt-2 text-lead text-text-muted">
                    New features, improvements and fixes in the Venn app and the
                    website.
                </p>

                {state === 'done' ? (
                    <p
                        role="status"
                        className="mt-6 flex h-12 items-center gap-2 text-nav font-medium text-success"
                    >
                        <Icon name="check" size={18} />
                        Subscribed. We will email {email.trim()} when a new
                        version ships.
                    </p>
                ) : (
                    <form
                        onSubmit={submit}
                        noValidate
                        className="mt-6 flex flex-wrap items-center gap-3"
                    >
                        <label className="relative w-full sm:w-[320px]">
                            <span className="sr-only">Email address</span>
                            <Icon
                                name="mail"
                                size={16}
                                className="absolute top-1/2 left-4 -translate-y-1/2 text-text-muted"
                            />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setState('idle');
                                }}
                                placeholder="you@example.com"
                                aria-invalid={state === 'error'}
                                aria-describedby={
                                    state === 'error'
                                        ? 'email-error'
                                        : undefined
                                }
                                className={cn(
                                    'h-12 w-full rounded-card border bg-surface pr-4 pl-[42px] text-nav text-text-strong placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none',
                                    state === 'error'
                                        ? 'border-danger'
                                        : 'border-line-strong',
                                )}
                            />
                        </label>
                        <button
                            type="submit"
                            className="inline-flex h-12 items-center rounded-card bg-brand px-5 text-nav font-semibold text-brand-fg hover:opacity-90"
                        >
                            Subscribe
                        </button>
                        <a
                            href="/changelog.rss"
                            className="ml-3 inline-flex items-center gap-1.5 text-nav font-semibold text-success hover:underline"
                        >
                            <Icon name="rss" size={16} />
                            RSS
                        </a>
                        {state === 'error' && (
                            <p
                                id="email-error"
                                className="w-full text-small text-danger"
                            >
                                Enter a valid email address.
                            </p>
                        )}
                    </form>
                )}
            </div>
        </section>
    );
}

/* ---------- Release ---------- */

function ReleaseEntry({
    release: r,
    fresh,
}: {
    release: Release;
    fresh: boolean;
}) {
    return (
        <article
            id={r.version.replace(/\s+/g, '-').toLowerCase()}
            className={cn(
                'grid scroll-mt-24 gap-4 border-t border-line pt-12 pb-[60px] md:grid-cols-[280px_1fr] md:gap-0',
                fresh &&
                    'animate-in duration-500 fade-in slide-in-from-bottom-2',
            )}
        >
            <div className="flex items-center gap-3 md:block md:pt-1.5">
                <p className="font-mono text-small text-text-body">
                    {r.date}
                    {r.time && (
                        <span className="ml-2 text-text-muted">{r.time}</span>
                    )}
                </p>
                <span className="inline-flex h-6 items-center rounded-control bg-surface-muted px-2.5 text-caption font-semibold text-text-body md:mt-3">
                    {r.version}
                </span>
            </div>

            <div className="min-w-0 md:max-w-[820px]">
                <h2 className="font-display text-[26px] leading-tight font-bold tracking-[-0.6px] text-text-strong md:text-[30px]">
                    {r.title}
                </h2>

                {r.image && (
                    <ThemedImage
                        base={r.image}
                        alt={`${r.title} screenshot`}
                        width={820}
                        height={520}
                        className="mt-5 h-auto w-full rounded-field border border-line"
                    />
                )}

                <p
                    className={cn(
                        'max-w-[760px] text-[16px] leading-[26px] text-text-muted',
                        r.image ? 'mt-7' : 'mt-3',
                    )}
                >
                    {r.summary}
                </p>

                <ul className="mt-5 flex flex-col gap-3">
                    {r.changes.map((c) => (
                        <li
                            key={c.text}
                            className="grid grid-cols-[100px_1fr] items-start gap-0"
                        >
                            <span
                                className={cn(
                                    'inline-flex h-6 w-fit items-center rounded-control px-2.5 text-caption font-semibold',
                                    tagStyle[c.tag],
                                )}
                            >
                                {c.tag}
                            </span>
                            <span className="pt-0.5 text-nav text-text-strong">
                                {c.text}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </article>
    );
}
