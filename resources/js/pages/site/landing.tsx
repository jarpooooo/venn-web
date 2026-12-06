import { Link } from '@inertiajs/react';
import { Seo } from '@/components/venn/seo';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/venn/icon';
import { Reveal } from '@/components/venn/reveal';
import { ThemedImage } from '@/components/venn/themed-image';
import { useClipboard } from '@/hooks/use-clipboard';
import { usePlatform } from '@/hooks/use-platform';
import { cn } from '@/lib/utils';
import {
    howSteps,
    monitoringPoints,
    platforms,
    shipSteps,
} from '@/data/landing';
import {
    STACK_PREVIEW,
    stackCounts,
    stackLogoSrc,
    stacks,
    type StackCategory,
} from '@/data/stacks';

const container = 'mx-auto w-full max-w-site px-4 md:px-6 xl:px-0';
const h2 =
    'font-display text-[32px] leading-[38px] font-bold tracking-[-0.8px] md:text-h2';

/** Mark Venn (logo-1) sebagai dekorasi, ukuran dari Figma. */
function Mark({ className }: { className?: string }) {
    return (
        <img
            src="/img/Untitled/logo-1.svg"
            alt=""
            aria-hidden
            className={cn(
                'pointer-events-none absolute select-none',
                className,
            )}
        />
    );
}

export default function Landing() {
    return (
        <>
            <Seo
                title="Set up, run and ship any stack"
                description="Import a GitHub repo or add a URL. Venn deploys JavaScript and static projects and tells you when one goes down."
            />
            <div className="overflow-x-clip">
                <Hero />
                <Reveal>
                    <DesktopApp />
                </Reveal>
                <Reveal>
                    <StackSection />
                </Reveal>
                <Reveal>
                    <HowItWorks />
                </Reveal>
                <Reveal>
                    <ShipTimeline />
                </Reveal>
                <Reveal>
                    <MonitoringBand />
                </Reveal>
            </div>
        </>
    );
}

/* ---------- 1. Hero ---------- */

function Hero() {
    const os = usePlatform();
    const osName = platforms.find((p) => p.id === os)?.name ?? 'macOS';
    const [copiedText, copy] = useClipboard();
    const command =
        os === 'windows'
            ? 'winget install Venn.Venn'
            : os === 'linux'
              ? 'curl -fsSL get.venn.dev | sh'
              : 'brew install --cask venn';

    return (
        <section className="relative lg:min-h-[786px]">
            {/* Layer 1 + 2: mark dan screenshot app (posisi dari frame 1440) */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[1440px] -translate-x-1/2 lg:block"
            >
                <Mark className="top-[398px] left-[650px] h-[300px] w-auto" />
                <Mark className="top-[20px] left-[1250px] h-[260px] w-auto" />
                <ThemedImage
                    base="/img/landing/hero-app"
                    alt=""
                    width={720}
                    height={594}
                    priority
                    className="absolute top-[94px] left-[720px] max-w-none"
                />
            </div>

            <div
                className={cn(container, 'relative pt-12 pb-16 lg:pt-[120px]')}
            >
                <div className="venn-stagger max-w-[600px]">
                    <h1 className="font-display text-[40px] leading-[44px] font-bold tracking-[-1px] text-text-strong md:text-display">
                        Node.js or plain HTML. Venn installs it, runs it, ships
                        it.
                    </h1>
                    <p className="mt-8 max-w-[540px] text-lead text-text-muted">
                        Pick a JavaScript framework or a static site. Venn sets
                        up Node.js 22, runs the app at a local .test address and
                        deploys it to Vercel. When something breaks, the alert
                        points to the deploy that did it.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-6">
                        <Link
                            href="/download"
                            className="inline-flex h-12 items-center gap-2.5 rounded-field bg-brand px-[18px] text-[16px] font-semibold text-brand-fg transition-opacity hover:opacity-90"
                        >
                            <Icon name="download" size={18} />
                            Download for {osName}
                        </Link>
                        <Link
                            href="/download"
                            className="inline-flex items-center gap-1.5 text-nav font-semibold text-success hover:underline"
                        >
                            Other platforms
                            <Icon name="arrowR" size={16} />
                        </Link>
                    </div>

                    <div className="mt-6 flex h-11 w-full max-w-[380px] items-center gap-2 rounded-field border border-line bg-surface-subtle pr-2 pl-3.5 font-mono text-small">
                        <span className="text-text-muted">$</span>
                        <span className="flex-1 truncate text-text-strong">
                            {command}
                        </span>
                        <button
                            type="button"
                            onClick={() => void copy(command)}
                            aria-label="Copy command"
                            className="inline-flex size-7 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted hover:text-text-strong"
                        >
                            <Icon
                                name={copiedText === command ? 'check' : 'copy'}
                                size={16}
                            />
                        </button>
                    </div>
                </div>

                <div className="mt-10 lg:hidden">
                    <ThemedImage
                        base="/img/landing/hero-app"
                        alt="Venn desktop app showing projects"
                        width={720}
                        height={594}
                        className="h-auto w-full"
                    />
                </div>
            </div>
        </section>
    );
}

/* ---------- 2. Get the desktop app ---------- */

function DesktopApp() {
    const os = usePlatform();

    return (
        <section className={cn(container, 'pt-6 pb-16 lg:pt-0 lg:pb-[148px]')}>
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <h2 className={cn(h2, 'text-text-strong')}>
                    Get the desktop app
                </h2>
                <p className="text-[16px] text-text-muted md:pb-2.5">
                    Free for local projects. Sign in only when you deploy.
                </p>
            </div>

            <div className="mt-5 grid rounded-frame border border-line bg-surface lg:grid-cols-3">
                {platforms.map((p, i) => (
                    <div
                        key={p.name}
                        className={cn(
                            'relative flex items-center justify-between gap-4 px-6 py-6 md:px-7',
                            i > 0 &&
                                'border-t border-line lg:border-t-0 lg:before:absolute lg:before:inset-y-6 lg:before:left-0 lg:before:w-px lg:before:bg-line',
                        )}
                    >
                        <div className="min-w-0">
                            <p className="flex items-baseline gap-6">
                                <span className="font-display text-h3 font-semibold text-text-strong">
                                    {p.name}
                                </span>
                                {p.id === os && (
                                    <span className="text-caption font-semibold whitespace-nowrap text-success">
                                        Your system
                                    </span>
                                )}
                            </p>
                            <p className="mt-2.5 text-body text-text-muted">
                                {p.detail}
                            </p>
                            <p className="mt-2 font-mono text-caption text-text-muted">
                                {p.file}
                            </p>
                        </div>
                        <Link
                            href="/download"
                            className={cn(
                                'inline-flex h-11 shrink-0 items-center gap-2 rounded-field px-2.5 pr-3 text-body font-semibold transition-colors',
                                p.id === os
                                    ? 'bg-brand text-brand-fg hover:opacity-90'
                                    : 'border border-line-strong bg-surface text-text-strong hover:bg-surface-muted',
                            )}
                        >
                            <Icon name="download" size={20} />
                            Download
                        </Link>
                    </div>
                ))}
            </div>

            <p className="mt-6 flex flex-wrap items-center gap-2.5 text-nav text-text-muted">
                Deploys and alerts live in the
                <Link
                    href="/login"
                    className="font-semibold text-success hover:underline"
                >
                    web dashboard
                </Link>
            </p>
        </section>
    );
}

/* ---------- helper: ganti langkah tiap N ms ---------- */

function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onChange = () => setReduced(mq.matches);
        onChange();
        mq.addEventListener('change', onChange);

        return () => mq.removeEventListener('change', onChange);
    }, []);

    return reduced;
}

/** Index 0..count-1 yang maju sendiri tiap `ms`. Berhenti saat `paused`. */
/** true selama elemen terlihat di layar (untuk menghentikan animasi di luar layar). */
function useInView<T extends Element>() {
    const ref = useRef<T>(null);
    const [inView, setInView] = useState(false);

    useEffect(() => {
        const el = ref.current;

        if (!el) {
            return;
        }

        const io = new IntersectionObserver(
            ([e]) => setInView(e.isIntersecting),
            {
                rootMargin: '100px',
            },
        );
        io.observe(el);

        return () => io.disconnect();
    }, []);

    return [ref, inView] as const;
}

function useCycle(count: number, ms: number, paused: boolean) {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (paused) {
            return;
        }

        const id = window.setTimeout(
            () => setIndex((i) => (i + 1) % count),
            ms,
        );

        return () => window.clearTimeout(id);
    }, [count, ms, paused, index]);

    return [index, setIndex] as const;
}

/* ---------- 3. Bring the stack ---------- */

const filters: ('All' | StackCategory)[] = [
    'All',
    'Languages',
    'Frameworks',
    'Libraries',
];

function StackSection() {
    const [filter, setFilter] = useState<'All' | StackCategory>('All');
    const [expanded, setExpanded] = useState(false);
    const sectionRef = useRef<HTMLElement>(null);

    const filtered =
        filter === 'All' ? stacks : stacks.filter((x) => x.category === filter);
    const canExpand = filter === 'All' && filtered.length > STACK_PREVIEW;
    const shown =
        expanded || !canExpand ? filtered : filtered.slice(0, STACK_PREVIEW);

    const toggle = () => {
        if (expanded) {
            sectionRef.current?.scrollIntoView({ behavior: 'smooth' });
        }

        setExpanded((v) => !v);
    };

    return (
        <section
            ref={sectionRef}
            id="stacks"
            className={cn(container, 'scroll-mt-24 pb-20 lg:pb-[88px]')}
        >
            <div className="flex flex-col gap-10 lg:flex-row lg:gap-[101px]">
                <div className="lg:sticky lg:top-24 lg:w-[300px] lg:shrink-0 lg:self-start lg:pt-[26px]">
                    <h2 className={cn(h2, 'max-w-[340px] text-text-strong')}>
                        Bring the stack you already use
                    </h2>
                    <div
                        role="tablist"
                        aria-label="Filter stacks"
                        className="mt-8 flex flex-wrap gap-1 lg:mt-[72px] lg:flex-col"
                    >
                        {filters.map((f) => (
                            <button
                                key={f}
                                type="button"
                                role="tab"
                                aria-selected={filter === f}
                                onClick={() => setFilter(f)}
                                className={cn(
                                    'flex h-8 shrink-0 items-center justify-between gap-6 rounded-field px-3 text-nav font-medium transition-colors',
                                    filter === f
                                        ? 'bg-surface-muted text-text-strong'
                                        : 'text-text-muted hover:text-text-strong',
                                )}
                            >
                                {f}
                                <span className="font-mono text-caption text-text-muted">
                                    {stackCounts[f]}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1">
                    <ul
                        key={filter}
                        id="stack-grid"
                        className="venn-stagger grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5"
                    >
                        {shown.map((x, i) => (
                            <li
                                key={x.name}
                                style={
                                    i >= STACK_PREVIEW
                                        ? {
                                              animationDelay: `${(i - STACK_PREVIEW) * 25}ms`,
                                          }
                                        : undefined
                                }
                                className="venn-lift flex h-[140px] flex-col items-center rounded-card border border-line bg-surface pt-[19px]"
                            >
                                <span className="flex size-16 items-center justify-center">
                                    <img
                                        src={stackLogoSrc(x.logo)}
                                        alt=""
                                        loading="lazy"
                                        style={{ width: x.logoWidth }}
                                        className={cn(
                                            'h-auto max-w-none',
                                            x.mono && 'dark:invert',
                                        )}
                                    />
                                </span>
                                <span className="mt-4 text-body font-semibold text-text-strong">
                                    {x.name}
                                </span>
                            </li>
                        ))}
                    </ul>
                    {canExpand && (
                        <div className="mt-6 flex justify-center">
                            <button
                                type="button"
                                onClick={toggle}
                                aria-expanded={expanded}
                                aria-controls="stack-grid"
                                className="inline-flex h-11 items-center gap-2 rounded-[22px] border border-line-strong bg-surface px-[22px] text-body font-semibold text-text-strong hover:bg-surface-muted"
                            >
                                {expanded
                                    ? 'Show less'
                                    : `Show all ${filtered.length}`}
                                <Icon
                                    name="chev"
                                    size={14}
                                    className={cn(
                                        'transition-transform',
                                        expanded && 'rotate-180',
                                    )}
                                />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

/* ---------- 4. How it works (ganti tiap 2 detik) ---------- */

const STEP_MS = 2000;

// Gambar sesuai konteks langkah: pilih stack, jalan lokal, deploy + monitor.
const howImages = [
    {
        base: '/img/landing/how-app',
        w: 820,
        h: 556,
        alt: 'Choosing a stack in the Venn app',
    },
    {
        base: '/img/landing/hero-app',
        w: 720,
        h: 594,
        alt: 'Dev server running locally',
    },
    {
        base: '/img/landing/monitor-app',
        w: 860,
        h: 582,
        alt: 'Production deployment with monitoring',
    },
];

function HowItWorks() {
    const reduced = usePrefersReducedMotion();
    const [hover, setHover] = useState(false);
    const [viewRef, inView] = useInView<HTMLElement>();
    const paused = reduced || hover || !inView;
    const [active, setActive] = useCycle(howSteps.length, STEP_MS, paused);

    return (
        <section
            ref={viewRef}
            className="relative bg-surface-subtle lg:h-[820px]"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
        >
            <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[1440px] -translate-x-1/2 overflow-hidden lg:block"
            >
                <Mark className="top-[40px] left-[1080px] h-[340px] w-auto" />
                {howImages.map((img, i) => (
                    <div
                        key={img.base}
                        className={cn(
                            'absolute top-[120px] left-[550px] transition-all duration-500',
                            active === i
                                ? 'translate-y-0 opacity-100'
                                : 'translate-y-3 opacity-0',
                        )}
                    >
                        <ThemedImage
                            base={img.base}
                            alt=""
                            width={img.w}
                            height={img.h}
                            className="max-w-none"
                        />
                    </div>
                ))}
            </div>

            <div
                className={cn(
                    container,
                    'relative py-16 lg:pt-[136px] lg:pb-0',
                )}
            >
                <h2 className={cn(h2, 'max-w-[440px] text-text-strong')}>
                    From an empty folder to a live URL
                </h2>
                <ol className="mt-10 flex max-w-[402px] flex-col gap-6 lg:mt-[72px]">
                    {howSteps.map((step, i) => (
                        <li key={step.no}>
                            <button
                                type="button"
                                onClick={() => setActive(i)}
                                aria-current={active === i ? 'step' : undefined}
                                className="flex w-full gap-5 text-left"
                            >
                                <span className="relative w-0.5 shrink-0 self-stretch overflow-hidden bg-line">
                                    {active === i && (
                                        <span
                                            key={`${i}-${paused}`}
                                            className={cn(
                                                'absolute inset-0 origin-top bg-step-active',
                                                !paused &&
                                                    'animate-[venn-fill_2s_linear_forwards]',
                                            )}
                                        />
                                    )}
                                </span>
                                <span
                                    className={cn(
                                        'py-0.5 transition-opacity duration-300',
                                        active === i
                                            ? 'opacity-100'
                                            : 'opacity-60',
                                    )}
                                >
                                    <span className="block font-mono text-small font-medium text-success">
                                        {step.no}
                                    </span>
                                    <span className="mt-1 block font-display text-h3 font-semibold text-text-strong">
                                        {step.title}
                                    </span>
                                    <span className="mt-2 block text-nav leading-[22px] text-text-muted">
                                        {step.text}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ol>

                <div className="mt-10 lg:hidden">
                    <ThemedImage
                        key={active}
                        base={howImages[active].base}
                        alt={howImages[active].alt}
                        width={howImages[active].w}
                        height={howImages[active].h}
                        className="h-auto w-full animate-in duration-500 fade-in"
                    />
                </div>
            </div>
        </section>
    );
}

/* ---------- 5. Ship timeline (berjalan seperti loading) ---------- */

function ShipTimeline() {
    const reduced = usePrefersReducedMotion();
    const count = shipSteps.length;
    // 0..count-1 = langkah aktif, count = semua selesai (jeda), lalu ulang
    const [viewRef, inView] = useInView<HTMLElement>();
    const [stage] = useCycle(count + 1, STEP_MS, reduced || !inView);
    const current = reduced ? count : stage;
    const fill = reduced ? 100 : Math.min(((stage + 1) / count) * 100, 100);

    return (
        <section
            ref={viewRef}
            className={cn(container, 'pt-16 pb-16 lg:pt-[126px] lg:pb-[100px]')}
        >
            <h2 className={cn(h2, 'max-w-[760px] text-text-strong')}>
                Build on desktop, ship and watch from the web.
            </h2>

            <ol className="relative mt-10 grid gap-10 md:grid-cols-2 md:gap-6 lg:mt-[42px]">
                <span
                    aria-hidden
                    className="absolute top-[332px] right-0 left-0 hidden h-px bg-line md:block"
                >
                    <span
                        className={cn(
                            'absolute inset-y-0 left-0 bg-success',
                            stage === 0 && !reduced
                                ? 'transition-none'
                                : 'transition-[width] duration-[2000ms] ease-linear',
                        )}
                        style={{
                            width: stage === 0 && !reduced ? '0%' : `${fill}%`,
                        }}
                    />
                </span>

                {shipSteps.map((step, i) => {
                    const isActive = current === i;
                    const pending = i > current;
                    const dot =
                        step.tone === 'danger'
                            ? 'bg-danger-badge'
                            : 'bg-success';

                    return (
                        <li key={step.title} className="relative">
                            <div
                                className={cn(
                                    'relative overflow-hidden rounded-frame transition-all duration-500',
                                    pending && 'opacity-40 saturate-50',
                                    isActive && '-translate-y-1',
                                )}
                            >
                                <ThemedImage
                                    base={`/img/landing/${step.image}`}
                                    alt=""
                                    width={384}
                                    height={300}
                                    className="h-auto w-full"
                                />
                                {pending && (
                                    <span
                                        aria-hidden
                                        className="absolute inset-0 -translate-x-full animate-[venn-shimmer_1.4s_ease-in-out_infinite] bg-linear-to-r from-transparent via-page/60 to-transparent"
                                    />
                                )}
                            </div>

                            <span className="relative mt-[27px] block size-[11px]">
                                {isActive && (
                                    <span
                                        aria-hidden
                                        className={cn(
                                            'absolute inset-0 animate-ping rounded-full',
                                            dot,
                                        )}
                                    />
                                )}
                                <span
                                    className={cn(
                                        'relative block size-full rounded-full ring-3 ring-page transition-colors duration-300',
                                        pending ? 'bg-line-strong' : dot,
                                    )}
                                />
                            </span>

                            <div
                                className={cn(
                                    'transition-opacity duration-500',
                                    pending ? 'opacity-50' : 'opacity-100',
                                )}
                            >
                                <p className="mt-3.5 font-mono text-small text-text-muted">
                                    {step.time}
                                </p>
                                <h3 className="mt-3 text-h4 font-semibold text-text-strong">
                                    {step.title}
                                </h3>
                                <p className="mt-3 max-w-[360px] text-nav leading-6 text-text-body">
                                    {step.text}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

/* ---------- 6. Monitoring band ---------- */

function MonitoringBand() {
    return (
        <section className="relative bg-band lg:h-[820px]">
            <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[1440px] -translate-x-1/2 overflow-hidden lg:block"
            >
                <Mark className="top-[380px] left-[1060px] h-[380px] w-auto" />
                <ThemedImage
                    base="/img/landing/monitor-app"
                    alt=""
                    width={860}
                    height={582}
                    className="absolute top-[100px] left-[550px] max-w-none"
                />
            </div>

            <div
                className={cn(
                    container,
                    'relative py-16 lg:pt-[176px] lg:pb-0',
                )}
            >
                <h2 className={cn(h2, 'max-w-[440px] text-band-title')}>
                    Know which deploy broke it.
                </h2>
                <p className="mt-10 max-w-[420px] text-[17px] leading-[26px] text-band-body">
                    invoice-desk v1.8.2 went out at 14:00. Errors started two
                    minutes later. The alert says so, and the rollback button is
                    right there.
                </p>
                <ul className="mt-[54px] flex flex-col gap-5">
                    {monitoringPoints.map((point) => (
                        <li
                            key={point}
                            className="flex items-center gap-3 text-[16px] font-medium text-band-title"
                        >
                            <Icon
                                name="check"
                                size={20}
                                className="text-band-check"
                            />
                            {point}
                        </li>
                    ))}
                </ul>

                <div className="mt-10 lg:hidden">
                    <ThemedImage
                        base="/img/landing/monitor-app"
                        alt="Project overview with an open alert"
                        width={860}
                        height={582}
                        className="h-auto w-full"
                    />
                </div>
            </div>
        </section>
    );
}
