import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Icon } from '@/components/venn/icon';
import { ThemeToggle } from '@/components/venn/theme-toggle';
import { VennLogo } from '@/components/venn/venn-logo';
import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { footerColumns, siteNav } from '@/data/navigation';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useLenis } from '@/hooks/use-lenis';
import { cn } from '@/lib/utils';

/** Website publik: navbar + footer (W01 Nav / Footer). */
export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    useLenis();
    const path = usePage().url.split('?')[0];

    return (
        <div className="flex min-h-svh flex-col bg-page text-text-strong">
            <SiteNav />
            <main key={path} className="venn-page flex-1">
                {children}
            </main>
            <SiteFooter />
        </div>
    );
}

function SiteNav() {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const [open, setOpen] = useState(false);

    return (
        <header className="sticky top-0 z-40 border-b border-line bg-page">
            <div className="mx-auto flex h-nav max-w-site items-center justify-between px-4 md:px-6 xl:px-0">
                <Link href="/" aria-label="Venn home">
                    <VennLogo height={30} />
                </Link>

                <nav className="hidden h-full items-center gap-1 md:flex">
                    {siteNav.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'relative flex h-full items-center px-2.5 text-nav font-medium text-text-body transition-colors after:absolute after:inset-x-0 after:bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-brand after:transition-transform after:duration-300 hover:text-text-strong hover:after:scale-x-100',
                                isCurrentOrParentUrl(item.href) &&
                                    'text-text-strong after:scale-x-100',
                            )}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="hidden items-center gap-4 md:flex">
                    <ThemeToggle />
                    <Link
                        href="/signin"
                        className="text-nav font-semibold text-text-strong hover:underline"
                    >
                        Sign in
                    </Link>
                    <Link
                        href="/download"
                        className="inline-flex h-10 items-center rounded-field bg-brand px-[18px] text-body font-semibold text-brand-fg transition-opacity hover:opacity-90"
                    >
                        Download
                    </Link>
                </div>

                <div className="flex items-center gap-1 md:hidden">
                    <ThemeToggle />
                    <Sheet open={open} onOpenChange={setOpen}>
                        <SheetTrigger
                            aria-label="Open menu"
                            className="inline-flex size-9 items-center justify-center rounded-field text-text-strong hover:bg-surface-muted"
                        >
                            <Icon name="list" size={20} />
                        </SheetTrigger>
                        <SheetContent
                            side="right"
                            className="w-72 border-line bg-page p-6"
                        >
                            <SheetTitle className="sr-only">Menu</SheetTitle>
                            <nav className="mt-8 flex flex-col gap-1">
                                {siteNav.map((item) => (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setOpen(false)}
                                        className="rounded-field px-2 py-2.5 text-nav font-medium text-text-body hover:bg-surface-muted"
                                    >
                                        {item.label}
                                    </Link>
                                ))}
                            </nav>
                            <div className="mt-6 flex flex-col gap-3 border-t border-line pt-6">
                                <Link
                                    href="/signin"
                                    className="inline-flex h-10 items-center justify-center rounded-field border border-line-strong text-body font-semibold text-text-strong"
                                >
                                    Sign in
                                </Link>
                                <Link
                                    href="/download"
                                    className="inline-flex h-10 items-center justify-center rounded-field bg-brand text-body font-semibold text-brand-fg"
                                >
                                    Download
                                </Link>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
        </header>
    );
}

function SiteFooter() {
    return (
        <footer className="border-t border-line bg-surface-subtle">
            <div className="mx-auto max-w-site px-4 pt-[60px] pb-8 md:px-6 xl:px-0">
                <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
                    <div>
                        <VennLogo height={28} />
                        <p className="mt-[18px] text-body leading-[22px] text-text-body">
                            Set up, run and ship JavaScript and static sites.
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-4">
                            <Link
                                href="/download"
                                className="inline-flex items-center rounded-field border border-line-strong bg-surface px-4 py-[9px] text-body font-medium text-text-strong hover:bg-surface-muted"
                            >
                                Download Venn
                            </Link>
                            <span className="text-small text-text-muted">
                                macOS, Windows and Linux
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:w-[560px] lg:gap-0">
                        {footerColumns.map((col) => (
                            <div key={col.title}>
                                <p className="text-body font-semibold text-text-strong">
                                    {col.title}
                                </p>
                                <ul className="mt-[18px] flex flex-col gap-[15px]">
                                    {col.links.map((link) => (
                                        <li key={link.label}>
                                            <Link
                                                href={link.href}
                                                className="text-body text-text-body hover:text-text-strong"
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-small text-text-muted sm:flex-row sm:items-center sm:justify-between">
                    <p>© 2026 Venn. Fictional brand project.</p>
                    <p className="flex items-center gap-2">
                        <span className="size-2 rounded-full bg-success" />
                        All systems normal
                    </p>
                </div>
            </div>
        </footer>
    );
}
