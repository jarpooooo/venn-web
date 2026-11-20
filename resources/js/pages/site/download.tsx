import { Head, Link } from '@inertiajs/react';
import { CommandBox } from '@/components/venn/command-box';
import { Icon } from '@/components/venn/icon';
import { ThemedImage } from '@/components/venn/themed-image';
import { downloadPlatforms, release } from '@/data/download';
import { usePlatform } from '@/hooks/use-platform';
import { cn } from '@/lib/utils';

const container = 'mx-auto w-full max-w-site px-4 md:px-6 xl:px-0';
const h2 =
    'font-display text-[32px] leading-[38px] font-bold tracking-[-0.8px] md:text-h2';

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

export default function Download() {
    return (
        <>
            <Head title="Download" />
            <div className="overflow-x-clip">
                <Hero />
                <AllPlatforms />
                <MobileBand />
                <Requirements />
            </div>
        </>
    );
}

/* ---------- Hero + detected platform ---------- */

function Hero() {
    const os = usePlatform();
    const p =
        downloadPlatforms.find((x) => x.id === os) ?? downloadPlatforms[0];

    return (
        <section className="relative lg:h-[600px]">
            <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[1440px] -translate-x-1/2 lg:block"
            >
                <Mark className="top-[38px] left-[1050px] h-[420px] w-auto" />
                <ThemedImage
                    base="/img/download/desktop"
                    alt=""
                    width={740}
                    height={513}
                    priority
                    className="absolute top-[108px] left-[680px] max-w-none"
                />
            </div>

            <div
                className={cn(container, 'relative pt-12 pb-12 lg:pt-[100px]')}
            >
                <h1 className="font-display text-[40px] leading-[46px] font-bold tracking-[-1.12px] text-text-strong md:text-[56px] md:leading-[64px]">
                    Download Venn 1.0
                </h1>
                <p className="mt-6 max-w-[520px] text-lead text-text-muted">
                    Free for local projects. Version {release.version}, released{' '}
                    {release.date}.
                </p>

                <div className="mt-5 max-w-[560px] rounded-[16px] border border-line bg-surface p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-small text-text-muted">
                                Looks like you are on {p.name}
                            </p>
                            <p className="mt-1 text-h3 font-bold text-text-strong">
                                {p.detected.title}
                            </p>
                        </div>
                        <div className="shrink-0 text-right text-small">
                            <p className="text-text-muted">{p.detected.size}</p>
                            <Link
                                href="/changelog"
                                className="mt-1 inline-block font-medium text-success hover:underline"
                            >
                                Release notes
                            </Link>
                        </div>
                    </div>
                    <div className="mt-[18px] flex flex-wrap gap-3">
                        <a
                            href="#"
                            className="inline-flex h-12 items-center gap-2.5 rounded-card bg-brand px-5 text-nav font-semibold text-brand-fg transition-opacity hover:opacity-90"
                        >
                            <Icon name="download" size={17} />
                            {p.detected.primary}
                        </a>
                        <a
                            href={p.detected.secondary.href}
                            className="inline-flex h-12 items-center rounded-card border border-line-strong bg-surface px-5 text-nav font-semibold text-text-strong hover:bg-surface-muted"
                        >
                            {p.detected.secondary.label}
                        </a>
                    </div>
                </div>

                <div className="mt-10 lg:hidden">
                    <ThemedImage
                        base="/img/download/desktop"
                        alt="Choosing a stack in the Venn desktop app"
                        width={740}
                        height={513}
                        className="h-auto w-full"
                    />
                </div>
            </div>
        </section>
    );
}

/* ---------- All platforms ---------- */

function AllPlatforms() {
    return (
        <section className={cn(container, 'pb-20 lg:pb-20')}>
            <h2 className={cn(h2, 'text-text-strong')}>All platforms</h2>

            <div className="mt-[22px] grid overflow-hidden rounded-frame border border-line bg-surface lg:grid-cols-3">
                {downloadPlatforms.map((p, i) => (
                    <div
                        key={p.id}
                        id={p.id}
                        className={cn(
                            'relative flex scroll-mt-24 flex-col px-6 pt-6 pb-8 sm:px-8 lg:min-h-[400px] lg:pb-10',
                            i > 0 &&
                                'border-t border-line lg:border-t-0 lg:before:absolute lg:before:inset-y-6 lg:before:left-0 lg:before:w-px lg:before:bg-line',
                        )}
                    >
                        <div className="flex items-center gap-4">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-card bg-surface-muted text-text-strong">
                                <Icon name="monitor" size={24} />
                            </span>
                            <span>
                                <span className="block text-h4 font-bold text-text-strong">
                                    {p.name}
                                </span>
                                <span className="mt-0.5 block text-small text-text-muted">
                                    {p.support}
                                </span>
                            </span>
                        </div>

                        <ul className="mt-6">
                            {p.builds.map((b) => (
                                <li
                                    key={b.label}
                                    className="flex items-center justify-between gap-3 border-t border-line py-3"
                                >
                                    <span>
                                        <span className="block text-nav font-semibold text-text-strong">
                                            {b.label}
                                        </span>
                                        <span className="mt-0.5 block text-small text-text-muted">
                                            {b.file}
                                        </span>
                                    </span>
                                    <a
                                        href="#"
                                        aria-label={`Download ${p.name} ${b.label}`}
                                        className="inline-flex size-9 items-center justify-center rounded-field border border-line-strong bg-surface text-text-strong hover:bg-surface-muted"
                                    >
                                        <Icon name="download" size={16} />
                                    </a>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-auto pt-8">
                            <p className="text-caption font-medium text-text-muted">
                                {p.commandLabel}
                            </p>
                            <CommandBox command={p.command} className="mt-2" />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

/* ---------- Mobile ---------- */

function MobileBand() {
    return (
        <section
            id="mobile"
            className="relative overflow-hidden bg-surface-subtle lg:h-[560px]"
        >
            <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[1440px] -translate-x-1/2 lg:block"
            >
                <Mark className="top-[140px] left-[1110px] h-[340px] w-auto" />
                <ThemedImage
                    base="/img/download/phone"
                    alt=""
                    width={350}
                    height={536}
                    className="absolute top-[25px] left-[940px] max-w-none"
                />
            </div>

            <div
                className={cn(
                    container,
                    'relative flex flex-col gap-10 py-16 lg:block lg:h-full lg:py-0 lg:pt-[144px]',
                )}
            >
                <div className="max-w-[520px]">
                    <h2 className={cn(h2, 'text-text-strong')}>
                        Keep an eye on things from your phone
                    </h2>
                    <p className="mt-6 max-w-[500px] text-[17px] leading-[26px] text-text-muted">
                        Alerts, deployments and rollback for iPhone and Android.
                        Sign in by scanning a code in the desktop app.
                    </p>
                    <div className="mt-10 flex flex-wrap gap-3">
                        {['App Store', 'Google Play'].map((store) => (
                            <a
                                key={store}
                                href="#"
                                className="inline-flex h-12 items-center gap-2.5 rounded-card border border-line-strong bg-surface px-5 text-nav font-semibold text-text-strong hover:bg-surface-muted"
                            >
                                <Icon name="phone" size={17} />
                                {store}
                            </a>
                        ))}
                    </div>
                </div>

                <div className="hidden w-[180px] shrink-0 flex-col items-center rounded-[16px] border border-line bg-surface px-7 pt-6 pb-5 sm:flex lg:absolute lg:top-[150px] lg:left-[640px]">
                    <span className="flex size-[120px] items-center justify-center rounded-field bg-surface-muted text-text-strong">
                        <Icon name="qr" size={48} />
                    </span>
                    <p className="mt-5 text-small font-medium text-text-muted">
                        Scan to get the app
                    </p>
                </div>

                <div className="lg:hidden">
                    <ThemedImage
                        base="/img/download/phone"
                        alt="Venn mobile app showing projects"
                        width={350}
                        height={536}
                        className="mx-auto h-auto w-full max-w-[350px]"
                    />
                </div>
            </div>
        </section>
    );
}

/* ---------- System requirements ---------- */

function Requirements() {
    return (
        <section className={cn(container, 'pt-[72px] pb-12')}>
            <h2 className={cn(h2, 'text-text-strong')}>System requirements</h2>
            <div className="mt-[26px] grid gap-8 sm:grid-cols-3 sm:gap-6">
                {downloadPlatforms.map((p) => (
                    <div key={p.id}>
                        <p className="text-[17px] font-semibold text-text-strong">
                            {p.name}
                        </p>
                        <ul className="mt-3.5 flex flex-col gap-3">
                            {p.requirements.map((r) => (
                                <li
                                    key={r}
                                    className="flex items-center gap-2.5 text-nav text-text-body"
                                >
                                    <Icon
                                        name="check"
                                        size={16}
                                        className="text-success"
                                    />
                                    {r}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            <p className="mt-9 text-nav text-text-muted">
                Looking for an older version?{' '}
                <Link
                    href="/changelog"
                    className="font-semibold text-success hover:underline"
                >
                    See the changelog
                </Link>
            </p>
        </section>
    );
}
