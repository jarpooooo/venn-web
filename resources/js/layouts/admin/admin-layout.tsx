import { Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { Icon } from '@/components/venn/icon';
import { ThemeToggle } from '@/components/venn/theme-toggle';
import { VennLogo } from '@/components/venn/venn-logo';
import { useCurrentUser } from '@/lib/current-user';
import type { IconName } from '@/lib/icon-map';
import { cn } from '@/lib/utils';

type Shared = {
    admin: { openReports: number } | null;
    flash: { status: string | null };
};

const NAV: { href: string; label: string; icon: IconName }[] = [
    { href: '/admin/users', label: 'Users', icon: 'users' },
    { href: '/admin/imports', label: 'Imports', icon: 'package' },
    { href: '/admin/reports', label: 'Reports', icon: 'flag' },
];

/**
 * Admin shell. Desktop (lg): 232px sidebar. Below that: a top bar and a
 * drawer with the same links. Content is capped at 1280px like the console.
 */
export default function AdminLayout({
    title,
    breadcrumb,
    children,
}: {
    title: string;
    breadcrumb?: React.ReactNode;
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const { flash } = usePage<Shared & Record<string, unknown>>().props;

    useEffect(() => {
        if (flash?.status) {
            toast.success(flash.status);
        }
    }, [flash?.status]);

    return (
        <div className="flex min-h-svh bg-app text-text-strong">
            <aside className="sticky top-0 hidden h-svh w-sidebar shrink-0 border-r border-line bg-surface-subtle lg:block">
                <Sidebar />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-topbar items-center gap-2 border-b border-line bg-app px-3 md:px-6">
                    <Sheet open={open} onOpenChange={setOpen}>
                        <SheetTrigger
                            aria-label="Open navigation"
                            className="venn-press -ml-1 inline-flex size-10 items-center justify-center rounded-field hover:bg-surface-muted lg:hidden"
                        >
                            <Icon name="list" size={20} />
                        </SheetTrigger>
                        <SheetContent
                            side="left"
                            className="w-sidebar max-w-none border-line bg-surface-subtle p-0"
                        >
                            <SheetTitle className="sr-only">
                                Admin navigation
                            </SheetTitle>
                            <Sidebar onNavigate={() => setOpen(false)} />
                        </SheetContent>
                    </Sheet>

                    <p className="min-w-0 truncate text-small font-semibold">
                        {breadcrumb ?? title}
                    </p>

                    <div className="ml-auto flex shrink-0 items-center gap-1 md:gap-2">
                        <ThemeToggle />
                        <Link
                            href="/projects"
                            className="venn-press hidden h-9 items-center rounded-field border border-line-strong bg-surface px-3.5 text-small font-semibold hover:bg-surface-muted sm:inline-flex"
                        >
                            Open console
                        </Link>
                    </div>
                </header>

                <main className="flex-1 px-4 pt-6 pb-12 md:px-8 lg:px-10">
                    <div className="venn-page mx-auto w-full max-w-[1280px]">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
    const { url, props } = usePage<Shared & Record<string, unknown>>();
    const { user } = useCurrentUser();
    const path = url.split('?')[0];
    const open = props.admin?.openReports ?? 0;

    return (
        <div className="flex h-full flex-col px-3 py-4">
            <div className="flex items-center gap-2 px-3 pb-4">
                <VennLogo height={22} />
                <span className="sr-only">Admin</span>
            </div>

            <div className="rounded-field border border-line bg-app px-3 py-2">
                <p className="text-2xs text-text-muted">Signed in as</p>
                <p className="truncate text-body font-semibold">{user?.name}</p>
            </div>

            <nav className="mt-4 flex flex-col gap-1" aria-label="Admin">
                {NAV.map((item) => {
                    const active =
                        path === item.href || path.startsWith(`${item.href}/`);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'venn-press flex h-10 items-center gap-2.5 rounded-field px-3 text-body font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                active
                                    ? 'bg-nav-active text-nav-active-fg'
                                    : 'text-text-body hover:bg-surface-muted hover:text-text-strong',
                            )}
                        >
                            <Icon name={item.icon} size={16} />
                            <span className="flex-1">{item.label}</span>
                            {item.href.endsWith('reports') && open > 0 && (
                                <span className="rounded-full bg-chip-neutral px-1.5 text-caption text-text-body">
                                    {open}
                                    <span className="sr-only"> open</span>
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            <Link
                href="/projects"
                onClick={onNavigate}
                className="venn-press mt-auto flex h-10 items-center gap-2.5 rounded-field px-3 text-body font-semibold text-text-body hover:bg-surface-muted hover:text-text-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
                <Icon name="arrowL" size={16} />
                Back to console
            </Link>
        </div>
    );
}
