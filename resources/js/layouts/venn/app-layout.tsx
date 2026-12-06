import { Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/venn/icon';
import { ThemeToggle } from '@/components/venn/theme-toggle';
import { VennLogo } from '@/components/venn/venn-logo';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import {
    appNav,
    appNavFooter,
    projectNav,
    type AppNavItem,
} from '@/data/navigation';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { api } from '@/lib/api';
import { useCurrentUser } from '@/lib/current-user';
import { useConsole, useUsage } from '@/lib/use-usage';
import { cn } from '@/lib/utils';

/** What the layout needs to know about the open project. */
type LayoutProject = { id: string; name: string; initials: string };

type AppLayoutProps = {
    /** Judul di tengah top bar (W11: "Monitoring") */
    title?: string;
    /** Kiri top bar (W11: "All projects" + updown) */
    scope?: string;
    /** Mode proyek (W12-W14): sidebar dan top bar berisi menu proyek */
    project?: LayoutProject;
    children: React.ReactNode;
};

/** Dashboard: sidebar 216px + top bar 52px, mengikuti W11 Projects. */
export default function VennAppLayout({
    title,
    scope = 'All projects',
    project,
    children,
}: AppLayoutProps) {
    const [open, setOpen] = useState(false);
    const { openIncidents: openCount } = useConsole();

    return (
        <div className="flex min-h-svh bg-page text-text-strong">
            <aside className="sticky top-0 hidden h-svh w-sidebar shrink-0 border-r border-line bg-surface-subtle md:block">
                <SidebarContent project={project} />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-topbar items-center gap-2 border-b border-line bg-page px-3 md:grid md:grid-cols-[1fr_auto_1fr] md:px-5">
                    <div className="flex items-center gap-2">
                        <Sheet open={open} onOpenChange={setOpen}>
                            <SheetTrigger
                                aria-label="Open navigation"
                                className="-ml-1 inline-flex size-9 items-center justify-center rounded-field hover:bg-surface-muted md:hidden"
                            >
                                <Icon name="list" size={20} />
                            </SheetTrigger>
                            <SheetContent
                                side="left"
                                className="w-sidebar max-w-none border-line bg-surface-subtle p-0"
                            >
                                <SheetTitle className="sr-only">
                                    Navigation
                                </SheetTitle>
                                <SidebarContent
                                    project={project}
                                    onNavigate={() => setOpen(false)}
                                />
                            </SheetContent>
                        </Sheet>
                        <ProjectSwitcher
                            project={project}
                            label={scope}
                            className="hidden sm:inline-flex"
                        />
                    </div>

                    <p className="min-w-0 flex-1 truncate text-body font-semibold md:flex-none md:text-center">
                        {title}
                    </p>

                    <div className="flex shrink-0 items-center justify-end gap-1 md:gap-3">
                        <ThemeToggle className="hidden md:inline-flex" />
                        <Link
                            href="/alerts"
                            aria-label="Alerts"
                            className="relative inline-flex size-[34px] items-center justify-center rounded-field text-text-strong hover:bg-surface-muted"
                        >
                            <Icon name="bell" size={18} />
                            {openCount > 0 && (
                                <span className="absolute top-[7px] right-[7px] size-2 rounded-full bg-danger-badge ring-2 ring-page" />
                            )}
                        </Link>
                        <NewMenu />
                    </div>
                </header>

                <main className="flex-1 px-4 py-5 md:px-10">{children}</main>
            </div>
        </div>
    );
}

function SidebarContent({
    project,
    onNavigate,
}: {
    project?: LayoutProject;
    onNavigate?: () => void;
}) {
    const nav = project ? projectNav(project.id) : appNav;
    const { user, workspace, initial } = useCurrentUser();
    const { openIncidents: openCount } = useConsole();

    return (
        <div className="flex h-full flex-col px-3 py-3.5">
            <div className="px-3 pt-1 pb-3">
                <VennLogo height={24} />
            </div>

            <DropdownMenu>
                <DropdownMenuTrigger className="flex h-[52px] w-full items-center justify-between gap-2 rounded-field border border-line bg-surface px-3 text-left hover:border-line-strong">
                    {project ? (
                        <span className="flex min-w-0 items-center gap-2.5">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-control bg-surface-muted text-2xs font-semibold">
                                {project.initials}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-body font-semibold text-text-strong">
                                    {project.name}
                                </span>
                                <span className="block truncate text-2xs text-text-muted">
                                    {workspace?.slug}
                                </span>
                            </span>
                        </span>
                    ) : (
                        <span>
                            <span className="block text-2xs text-text-muted">
                                Workspace
                            </span>
                            <span className="block text-body font-semibold text-text-strong">
                                {workspace?.slug}
                            </span>
                        </span>
                    )}
                    <Icon
                        name="updown"
                        size={16}
                        className="shrink-0 text-text-muted"
                    />
                </DropdownMenuTrigger>
                <ProjectMenuItems current={project?.id} />
            </DropdownMenu>

            <nav className="mt-3.5 flex flex-col gap-0.5">
                {nav.map((item) => (
                    <NavItem
                        key={item.href}
                        item={{
                            ...item,
                            badge: item.href.endsWith('/alerts')
                                ? openCount
                                : item.badge,
                        }}
                        onNavigate={onNavigate}
                    />
                ))}
            </nav>

            <div className="mt-auto flex flex-col gap-0.5">
                <UsageBlock />
                {appNavFooter.map((item) => (
                    <NavItem
                        key={item.href}
                        item={item}
                        onNavigate={onNavigate}
                    />
                ))}

                <div className="mt-2.5 flex h-[52px] items-center gap-2 rounded-field bg-surface-muted px-3">
                    <Link
                        href="/settings/account"
                        onClick={onNavigate}
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-control hover:opacity-80"
                    >
                        <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-nav-active text-small font-semibold text-nav-active-fg">
                            {initial}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-small font-semibold text-text-strong">
                                {user?.name}
                            </span>
                            <span className="block truncate text-caption text-text-muted">
                                {user?.email}
                            </span>
                        </span>
                    </Link>
                    <ThemeToggle className="md:hidden" />
                </div>
            </div>
        </div>
    );
}

/** Sidebar usage (W11c+): shared Vercel account limits. Red when full (W11h). */
function UsageBlock() {
    const u = useUsage();

    return (
        <div className="mb-3 flex flex-col gap-3 px-0">
            {[
                { label: 'Projects', ...u.projects },
                { label: 'Deploys today', ...u.deploys },
                { label: '1-minute checks', ...u.fast_checks },
            ].map((row) => {
                const full = row.used >= row.limit;

                return (
                    <div key={row.label} className="flex flex-col gap-1.5">
                        <div className="flex items-start justify-between text-small">
                            <span className="text-text-muted">{row.label}</span>
                            <span
                                className={cn(
                                    'font-medium',
                                    full && row.limit > 1
                                        ? 'text-danger'
                                        : 'text-text-strong',
                                )}
                            >
                                {row.used} of {row.limit}
                            </span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-[2px] bg-line">
                            <div
                                className={cn(
                                    'h-full',
                                    full && row.limit > 1
                                        ? 'bg-danger'
                                        : 'bg-brand',
                                )}
                                style={{
                                    width: `${Math.min(100, (row.used / row.limit) * 100)}%`,
                                }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function NavItem({
    item,
    onNavigate,
}: {
    item: AppNavItem;
    onNavigate?: () => void;
}) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const active = item.exact
        ? isCurrentUrl(item.href)
        : isCurrentOrParentUrl(item.href);

    return (
        <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'flex h-[38px] items-center gap-2.5 rounded-control px-3 text-body font-medium transition-colors',
                active
                    ? 'bg-nav-active text-nav-active-fg'
                    : 'text-text-body hover:bg-surface-muted hover:text-text-strong',
            )}
        >
            <Icon name={item.icon} size={18} />
            <span className="flex-1">{item.label}</span>
            {item.badge ? (
                <span className="flex size-5 items-center justify-center rounded-[10px] bg-danger-badge text-caption font-semibold text-white">
                    {item.badge}
                </span>
            ) : null}
        </Link>
    );
}

/** Tombol New (Ctrl N): menu tambah proyek. Disabled at the project limit (W11h). */
function NewMenu() {
    const [open, setOpen] = useState(false);
    const { projects: p } = useUsage();
    const full = p.used >= p.limit;

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (
                !full &&
                (e.ctrlKey || e.metaKey) &&
                e.key.toLowerCase() === 'n'
            ) {
                e.preventDefault();
                setOpen(true);
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [full]);

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger
                disabled={full}
                title={full ? 'Project limit reached' : undefined}
                className="inline-flex h-[33px] items-center gap-2 rounded-field px-2 text-body font-medium hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-40 disabled:hover:bg-transparent"
            >
                <Icon name="plus" size={16} />
                <span className="hidden sm:inline">New</span>
                <span className="hidden text-caption font-medium text-text-muted lg:inline">
                    Ctrl N
                </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                    <Link href="/projects/new?source=github">
                        <Icon name="github" size={16} />
                        Import from GitHub
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/projects/new?source=url">
                        <Icon name="activity" size={16} />
                        Monitor a URL
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/download">
                        <Icon name="terminal" size={16} />
                        Link from desktop app
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

/** Isi dropdown pilih proyek (dipakai di sidebar dan top bar). */
function ProjectMenuItems({ current }: { current?: string }) {
    const { projects, workspaces } = useConsole();
    const { workspace } = useCurrentUser();

    const switchTo = (id: string) =>
        api('PUT', 'me/workspace', { workspace: id })
            .then(() => router.visit('/projects'))
            .catch(() => undefined);

    return (
        <DropdownMenuContent align="start" className="w-60">
            {workspaces.length > 1 && (
                <>
                    {workspaces.map((w) => (
                        <DropdownMenuItem
                            key={w.id}
                            onSelect={() => void switchTo(w.id)}
                        >
                            <span className="flex-1 truncate">
                                {w.name}
                                <span className="ml-1.5 text-2xs text-text-muted">
                                    {w.type}
                                </span>
                            </span>
                            {w.id === workspace?.id && (
                                <Icon name="check" size={14} />
                            )}
                        </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                </>
            )}
            <DropdownMenuItem asChild>
                <Link href="/projects">
                    <Icon name="grid" size={16} />
                    All projects
                </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {projects.map((p) => (
                <DropdownMenuItem key={p.id} asChild>
                    <Link href={`/projects/${p.id}`}>
                        <span className="flex size-5 items-center justify-center rounded-[4px] bg-surface-muted text-[9px] font-semibold">
                            {p.initials}
                        </span>
                        <span className="flex-1">{p.name}</span>
                        {p.id === current && <Icon name="check" size={14} />}
                    </Link>
                </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
    );
}

function ProjectSwitcher({
    project,
    label,
    className,
}: {
    project?: LayoutProject;
    label: string;
    className?: string;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className={cn(
                    'items-center gap-2 rounded-control px-1 py-1 text-body font-semibold hover:bg-surface-muted',
                    className,
                )}
            >
                {project && (
                    <span className="flex size-6 items-center justify-center rounded-control bg-surface-muted text-2xs font-semibold">
                        {project.initials}
                    </span>
                )}
                {project ? project.name : label}
                <Icon name="updown" size={14} className="text-text-muted" />
            </DropdownMenuTrigger>
            <ProjectMenuItems current={project?.id} />
        </DropdownMenu>
    );
}
