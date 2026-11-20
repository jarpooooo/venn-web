import { Head } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Icon } from '@/components/venn/icon';
import { ThemedImage } from '@/components/venn/themed-image';
import {
    olderReleases,
    releases,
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

export default function Changelog() {
    const [showOlder, setShowOlder] = useState(false);
    const list = showOlder ? [...releases, ...olderReleases] : releases;

    return (
        <>
            <Head title="Changelog" />
            <div className="overflow-x-clip">
                <Header />

                <div className={cn(container, 'pb-12')}>
                    {list.map((r, i) => (
                        <ReleaseEntry
                            key={r.version}
                            release={r}
                            fresh={i >= releases.length}
                        />
                    ))}

                    {!showOlder && (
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
                    New features, improvements and fixes in Venn.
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
            id={r.version}
            className={cn(
                'grid scroll-mt-24 gap-4 border-t border-line pt-12 pb-[60px] md:grid-cols-[280px_1fr] md:gap-0',
                fresh &&
                    'animate-in duration-500 fade-in slide-in-from-bottom-2',
            )}
        >
            <div className="flex items-center gap-3 md:block md:pt-1.5">
                <p className="font-mono text-small text-text-body">{r.date}</p>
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
