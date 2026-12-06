import { cn } from '@/lib/utils';
import { Seo } from '@/components/venn/seo';

const container = 'mx-auto w-full max-w-site px-4 md:px-6 xl:px-0';
const LIGHT = '/brand/venn-lockup-light.svg';
const DARK = '/brand/venn-lockup-dark.svg';

/** Brand colors are content on this page (W20), not UI tokens. */
const colors = [
    { name: 'Ink', hex: '#262752', use: 'Text and buttons on light' },
    { name: 'Signal yellow', hex: '#FFDE59', use: 'Buttons on dark' },
    { name: 'Live teal', hex: '#00757D', use: 'Links and Live status' },
    { name: 'Mark teal', hex: '#40B1C5', use: 'Logo only' },
    { name: 'Mark yellow', hex: '#FFE682', use: 'Logo only' },
    { name: 'Mark coral', hex: '#FF8181', use: 'Logo only' },
];

const type = [
    {
        sample: 'Aa',
        weight: 'font-bold',
        family: 'font-display',
        name: 'Bricolage Grotesque',
        use: 'Headlines',
    },
    {
        sample: 'Aa',
        weight: 'font-semibold',
        family: 'font-sans',
        name: 'Inter',
        use: 'Interface and body text',
    },
    {
        sample: 'Aa',
        weight: 'font-normal',
        family: 'font-mono',
        name: 'JetBrains Mono',
        use: 'Code and commands',
    },
];

const donts = [
    { label: 'Rotate it', className: 'rotate-[-14deg]' },
    { label: 'Change its colors', className: 'hue-rotate-[140deg]' },
    {
        label: 'Add shadows or effects',
        className: 'drop-shadow-[4px_6px_2px_rgba(0,0,0,0.45)]',
    },
    { label: 'Put it on busy backgrounds', className: '', busy: true },
];

const h2 = 'font-display text-[28px] font-bold text-text-strong md:text-[32px]';

/** W20 Brand. */
export default function Brand() {
    return (
        <>
            <Seo
                title="Brand"
                description="The Venn logo, colors and type, with how to use them."
            />
            <div className={cn(container, 'pt-12 pb-24 lg:pt-[100px]')}>
                <div className="flex flex-wrap items-end justify-between gap-6">
                    <div className="max-w-[680px]">
                        <h1 className="font-display text-[40px] leading-tight font-bold tracking-[-1.12px] text-text-strong md:text-display">
                            Using the Venn brand
                        </h1>
                        <p className="mt-4 text-lead text-text-muted">
                            Logo files, colors and type for anyone writing about
                            Venn. Keep the mark as it is: same shape, same
                            colors, enough room around it.
                        </p>
                    </div>
                    <div>
                        <a
                            href={LIGHT}
                            download="venn-logo.svg"
                            className="inline-flex h-11 items-center rounded-control bg-brand px-5 text-nav font-semibold text-brand-fg hover:opacity-90"
                        >
                            Download logo
                        </a>
                        <p className="mt-2 text-body text-text-muted">
                            SVG · light and dark versions below
                        </p>
                    </div>
                </div>

                <section className="mt-16">
                    <h2 className={h2}>Logo</h2>
                    <div className="mt-6 grid gap-5 md:grid-cols-2">
                        {[
                            {
                                src: LIGHT,
                                label: 'On light backgrounds',
                                bg: 'bg-white border border-line',
                            },
                            {
                                src: DARK,
                                label: 'On dark backgrounds',
                                bg: 'bg-[#14152e]',
                            },
                        ].map((l) => (
                            <figure key={l.label}>
                                <a
                                    href={l.src}
                                    download
                                    className={cn(
                                        'flex h-[220px] items-center justify-center rounded-[14px]',
                                        l.bg,
                                    )}
                                >
                                    <img
                                        src={l.src}
                                        alt={`Venn logo, ${l.label.toLowerCase()}`}
                                        className="h-12 w-auto"
                                    />
                                </a>
                                <figcaption className="mt-2 text-small font-medium text-text-body">
                                    {l.label}
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </section>

                <section className="mt-16">
                    <h2 className={h2}>Space and size</h2>
                    <div className="mt-6 grid gap-5 md:grid-cols-2">
                        <div className="flex h-[180px] items-center justify-center rounded-[14px] border border-line bg-surface">
                            <span className="border border-dashed border-success p-6">
                                <img
                                    src={LIGHT}
                                    alt=""
                                    className="h-12 w-auto dark:hidden"
                                />
                                <img
                                    src={DARK}
                                    alt=""
                                    className="hidden h-12 w-auto dark:block"
                                />
                            </span>
                        </div>
                        <div className="flex h-[180px] items-end justify-center gap-10 rounded-[14px] border border-line bg-surface pb-10">
                            {[24, 48].map((h) => (
                                <span
                                    key={h}
                                    className="flex flex-col items-center gap-2"
                                >
                                    <img
                                        src={LIGHT}
                                        alt=""
                                        style={{ height: h }}
                                        className="w-auto dark:hidden"
                                    />
                                    <img
                                        src={DARK}
                                        alt=""
                                        style={{ height: h }}
                                        className="hidden w-auto dark:block"
                                    />
                                    <span className="text-small font-medium text-text-muted">
                                        {h}px
                                    </span>
                                </span>
                            ))}
                        </div>
                    </div>
                    <ul className="mt-4 flex flex-col gap-1 text-small font-medium text-text-body">
                        <li>
                            Keep at least half the logo height clear on every
                            side.
                        </li>
                        <li>
                            Smallest size: 24 px tall on screen, 8 mm in print.
                        </li>
                    </ul>
                </section>

                <section className="mt-16">
                    <h2 className={h2}>Colors</h2>
                    <ul className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-6">
                        {colors.map((c) => (
                            <li key={c.hex}>
                                <span
                                    className="block h-24 rounded-card border border-line"
                                    style={{ backgroundColor: c.hex }}
                                />
                                <p className="mt-2 text-body font-semibold">
                                    {c.name}
                                </p>
                                <p className="font-mono text-caption text-text-muted">
                                    {c.hex}
                                </p>
                                <p className="text-caption text-text-muted">
                                    {c.use}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="mt-16">
                    <h2 className={h2}>Type</h2>
                    <ul className="mt-6 grid gap-5 md:grid-cols-3">
                        {type.map((t) => (
                            <li
                                key={t.name}
                                className="rounded-[14px] border border-line bg-surface p-6"
                            >
                                <span
                                    className={cn(
                                        'block text-[64px] leading-none text-text-strong',
                                        t.family,
                                        t.weight,
                                    )}
                                >
                                    {t.sample}
                                </span>
                                <p className="mt-5 text-title font-semibold">
                                    {t.name}
                                </p>
                                <p className="text-body text-text-muted">
                                    {t.use}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="mt-16">
                    <h2 className={h2}>Please don&apos;t</h2>
                    <ul className="mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
                        {donts.map((d) => (
                            <li key={d.label}>
                                <div
                                    className={cn(
                                        'relative flex h-[140px] items-center justify-center overflow-hidden rounded-[14px] border border-line bg-white',
                                        d.busy &&
                                            'bg-[repeating-linear-gradient(45deg,#ff8181_0_12px,#40b1c5_12px_24px,#ffe682_24px_36px)]',
                                    )}
                                >
                                    <img
                                        src={LIGHT}
                                        alt=""
                                        className={cn(
                                            'h-9 w-auto',
                                            d.className,
                                        )}
                                    />
                                    <span
                                        aria-hidden
                                        className="absolute inset-x-6 top-1/2 h-0.5 -rotate-[24deg] bg-danger/70"
                                    />
                                </div>
                                <p className="mt-2 text-body font-semibold">
                                    {d.label}
                                </p>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-8 text-body text-text-muted">
                        Questions about using the brand? Write to{' '}
                        <a
                            href="mailto:brand@venn.dev"
                            className="font-semibold text-text-strong underline"
                        >
                            brand@venn.dev
                        </a>
                        .
                    </p>
                </section>
            </div>
        </>
    );
}
