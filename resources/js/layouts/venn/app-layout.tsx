import { Link, router, usePage } from '@inertiajs/react';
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
    /** Page heading and browser context (Projects, Alerts, ...) */
    title?: string;
    /** Short line under the heading */
    description?: string;
    /** Right side of the heading row: page-level buttons */
    actions?: React.ReactNode;
    /** Pages that draw their own heading set this to false */
    heading?: boolean;
    /** Workspace name shown in the top bar */
    scope?: string;
    /** Project mode (W12-W14): the sidebar and menus are about one project */
    project?: LayoutProject;
    children: React.ReactNode;
};

/**
 * Dashboard shell. Phones: top bar, drawer and a bottom tab bar. Tablets
 * (md): an icon rail. Desktop (lg): the full 232px sidebar. The page content
 * enters once per page, keyed by path so filters and tabs do not replay it.
 */
export default function VennAppLayout({
    title,
    description,
    actions,
    heading = true,
    scope = 'All projects',
    project,
    children,
}: AppLayoutProps) {
    const [open, setOpen] = useState(false);
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <div className="flex min-h-svh bg-app text-text-strong">
            <aside className="sticky top-0 hidden h-svh w-rail shrink-0 border-r border-line bg-surface md:block lg:w-sidebar">
                <SidebarContent project={project} />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-topbar items-center gap-2 border-b border-line bg-app px-3 md:px-6">
                    <Sheet open={open} onOpenChange={setOpen}>
                        <SheetTrigger
                            aria-label="Open navigation"
                            className="venn-press -ml-1 inline-flex size-10 items-center justify-center rounded-field hover:bg-surface-muted md:hidden"
                        >
                            <Icon name="list" size={20} />
                        </SheetTrigger>
                        <SheetContent
                            side="left"
                            className="w-sidebar max-w-none border-line bg-surface p-0"
                        >
                            <SheetTitle className="sr-only">
                                Navigation
                            </SheetTitle>
                            <SidebarContent
                                drawer
                                project={project}
                                onNavigate={() => setOpen(false)}
                            />
                        </SheetContent>
                    </Sheet>

                    <ProjectSwitcher project={project} label={scope} />

                    <div className="ml-auto flex shrink-0 items-center gap-1 md:gap-2">
                        <ThemeToggle />
                        <AlertsBell />
                        <NewMenu />
                    </div>
                </header>

                <main className="flex-1 px-4 pt-6 pb-28 md:px-8 md:pb-12 lg:px-10">
                    <div
                        key={path}
                        className="venn-page mx-auto w-full max-w-[1280px]"
                    >
                        {heading && title && (
                            <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                                <div className="min-w-0">
                                    <h1 className="text-[26px] leading-8 font-bold tracking-[-0.02em] text-text-strong md:text-[30px] md:leading-9">
                                        {title}
                                    </h1>
                                    {description && (
                                        <p className="mt-1 max-w-[62ch] text-body text-text-muted">
                                            {description}
                                        </p>
                                    )}
                                </div>
                                {actions && (
                                    <div className="flex flex-wrap items-center gap-2">
                                        {actions}
                                    </div>
                                )}
                            </div>
                        )}
                        {children}
                    </div>
                </main>
            </div>

            <MobileTabs project={project} onMore={() => setOpen(true)} />
        </div>
    );
}

function AlertsBell() {
    const { openIncidents } = useConsole();

    return (
        <Link
            href="/alerts"
            aria-label={
                openIncidents > 0 ? `Alerts, ${openIncidents} open` : 'Alerts'
            }
            className="venn-press relative inline-flex size-10 items-center justify-center rounded-field text-text-body hover:bg-surface-muted hover:text-text-strong md:size-9"
        >
            <Icon name="bell" size={18} />
            {openIncidents > 0 && (
                <span className="absolute top-2 right-2 size-2 rounded-full bg-danger-badge ring-2 ring-app md:top-[7px] md:right-[7px]" />
            )}
        </Link>
    );
}

function SidebarContent({
    project,
    onNavigate,
    drawer = false,
}: {
    project?: LayoutProject;
    onNavigate?: () => void;
    /** In the phone drawer everything shows, like the desktop sidebar. */
    drawer?: boolean;
}) {
    const nav = project ? projectNav(project.id) : appNav;
    const { user, workspace, initial } = useCurrentUser();
    const { openIncidents: openCount } = useConsole();
    // Rail (md only) hides text; the drawer and lg show it.
    const block = drawer ? 'flex' : 'hidden lg:flex';

    return (
        <div
            className={cn(
                'flex h-full flex-col py-4',
                drawer ? 'px-3' : 'px-2 lg:px-3',
            )}
        >
            <div
                className={cn(
                    'pb-4',
                    drawer
                        ? 'px-3'
                        : 'flex justify-center px-1 lg:block lg:px-3',
                )}
            >
                <VennLogo
                    height={drawer ? 24 : 22}
                    className={drawer ? '' : 'max-lg:hidden'}
                />
                {!drawer && (
                    <span
                        aria-hidden
                        className="flex size-9 items-center justify-center rounded-field bg-brand text-small font-bold text-brand-fg lg:hidden"
                    >
                        V
                    </span>
                )}
            </div>

            <DropdownMenu>
                <DropdownMenuTrigger
                    className={cn(
                        'venn-press flex w-full items-center rounded-field border border-line bg-app text-left hover:border-line-strong',
                        drawer
                            ? 'h-[52px] justify-between gap-2 px-3'
                            : 'h-11 justify-center lg:h-[52px] lg:justify-between lg:gap-2 lg:px-3',
                    )}
                    title={project ? project.name : workspace?.slug}
                >
                    {project ? (
                        <span className="flex min-w-0 items-center gap-2.5">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-control bg-surface-muted text-2xs font-semibold">
                                {project.initials}
                            </span>
                            <span
                                className={cn(
                                    'min-w-0',
                                    block === 'flex'
                                        ? 'block'
                                        : 'hidden lg:block',
                                )}
                            >
                                <span className="block truncate text-body font-semibold text-text-strong">
                                    {project.name}
                                </span>
                                <span className="block truncate text-2xs text-text-muted">
                                    {workspace?.slug}
                                </span>
                            </span>
                        </span>
                    ) : (
                        <span className="min-w-0">
                            <span
                                className={cn(
                                    'text-2xs text-text-muted',
                                    drawer ? 'block' : 'hidden lg:block',
                                )}
                            >
                                Workspace
                            </span>
                            <span
                                className={cn(
                                    'block truncate text-body font-semibold text-text-strong',
                                    drawer ? '' : 'max-lg:hidden',
                                )}
                            >
                                {workspace?.slug}
                            </span>
                            {!drawer && (
                                <span className="flex size-7 items-center justify-center rounded-control bg-surface-muted text-2xs font-semibold lg:hidden">
                                    {(workspace?.slug ?? '?')[0]?.toUpperCase()}
                                </span>
                            )}
                        </span>
                    )}
                    <Icon
                        name="updown"
                        size={16}
                        className={cn(
                            'shrink-0 text-text-muted',
                            drawer ? '' : 'hidden lg:block',
                        )}
                    />
                </DropdownMenuTrigger>
                <ProjectMenuItems current={project?.id} />
            </DropdownMenu>

            <nav className="mt-4 flex flex-col gap-1" aria-label="Main">
                {nav.map((item) => (
                    <NavItem
                        key={item.href}
                        drawer={drawer}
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

            <div className="mt-auto flex flex-col gap-1">
                <div className={block}>
                    <UsageBlock />
                </div>
                {appNavFooter.map((item) => (
                    <NavItem
                        key={item.href}
                        drawer={drawer}
                        item={item}
                        onNavigate={onNavigate}
                    />
                ))}

                {user?.is_admin && (
                    <NavItem
                        drawer={drawer}
                        item={{
                            href: '/admin/users',
                            label: 'Admin panel',
                            icon: 'flag',
                        }}
                        onNavigate={onNavigate}
                    />
                )}

                <Link
                    href="/settings/account"
                    onClick={onNavigate}
                    title={user?.name}
                    className={cn(
                        'venn-press mt-2 flex items-center rounded-field bg-surface-muted hover:opacity-90',
                        drawer
                            ? 'h-[52px] gap-2 px-3'
                            : 'h-11 justify-center lg:h-[52px] lg:justify-start lg:gap-2 lg:px-3',
                    )}
                >
                    <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-nav-active text-small font-semibold text-nav-active-fg">
                        {initial}
                    </span>
                    <span
                        className={cn(
                            'min-w-0 flex-1',
                            drawer ? 'block' : 'hidden lg:block',
                        )}
                    >
                        <span className="block truncate text-small font-semibold text-text-strong">
                            {user?.name}
                        </span>
                        <span className="block truncate text-caption text-text-muted">
                            {user?.email}
                        </span>
                    </span>
                </Link>
            </div>
        </div>
    );
}

/** Sidebar usage (W11c+): shared Vercel account limits. Red when full (W11h). */
function UsageBlock() {
    const u = useUsage();

    return (
        <div className="mb-3 flex w-full flex-col gap-3">
            {[
                { label: 'Projects', ...u.projects },
                { label: 'Deploys today', ...u.deploys },
                { label: '1-minute checks', ...u.fast_checks },
            ].map((row) => {
                const full = row.used >= row.limit;
                const danger = full && row.limit > 1;

                return (
                    <div key={row.label} className="flex flex-col gap-1.5">
                        <div className="flex items-start justify-between text-small">
                            <span className="text-text-muted">{row.label}</span>
                            <span
                                className={cn(
                                    'tabular font-medium',
                                    danger ? 'text-danger' : 'text-text-strong',
                                )}
                            >
                                {row.used} of {row.limit}
                            </span>
                        </div>
                        <div
                            role="progressbar"
                            aria-label={row.label}
                            aria-valuemin={0}
                            aria-valuemax={row.limit}
                            aria-valuenow={row.used}
                            className="h-1.5 overflow-hidden rounded-full bg-line"
                        >
                            <div
                                className={cn(
                                    'h-full origin-left rounded-full transition-[transform] duration-700 ease-venn',
                                    danger ? 'bg-danger' : 'bg-brand',
                                )}
                                style={{
                                    width: '100%',
                                    transform: `scaleX(${Math.min(1, row.used / row.limit)})`,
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
    drawer,
}: {
    item: AppNavItem;
    onNavigate?: () => void;
    drawer: boolean;
}) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const active = item.exact
        ? isCurrentUrl(item.href)
        : isCurrentOrParentUrl(item.href);

    return (
        <Link
            href={item.href}
            onClick={onNavigate}
            title={item.label}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'venn-press group relative flex items-center rounded-control text-body font-medium transition-colors duration-200',
                drawer
                    ? 'h-10 gap-2.5 px-3'
                    : 'h-10 justify-center lg:justify-start lg:gap-2.5 lg:px-3',
                active
                    ? 'bg-nav-active text-nav-active-fg shadow-card'
                    : 'text-text-body hover:bg-surface-muted hover:text-text-strong',
            )}
        >
            <Icon
                name={item.icon}
                size={18}
                className="shrink-0 transition-transform duration-200 ease-venn group-hover:scale-110"
            />
            <span className={cn('flex-1', drawer ? '' : 'hidden lg:inline')}>
                {item.label}
            </span>
            {item.badge ? (
                <span
                    className={cn(
                        'tabular flex size-5 items-center justify-center rounded-full bg-danger-badge text-caption font-semibold text-white',
                        !drawer &&
                            'max-lg:absolute max-lg:top-0.5 max-lg:right-1 max-lg:size-4 max-lg:text-2xs',
                    )}
                >
                    {item.badge}
                </span>
            ) : null}
        </Link>
    );
}

/** Phones: the main places one thumb away. The rest lives in the drawer. */
function MobileTabs({
    project,
    onMore,
}: {
    project?: LayoutProject;
    onMore: () => void;
}) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const { openIncidents } = useConsole();
    const items = (project ? projectNav(project.id) : appNav).slice(0, 4);

    return (
        <nav
            aria-label="Quick navigation"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
        >
            <ul className="grid grid-cols-5">
                {items.map((item) => {
                    const active = item.exact
                        ? isCurrentUrl(item.href)
                        : isCurrentOrParentUrl(item.href);
                    const badge = item.href.endsWith('/alerts')
                        ? openIncidents
                        : 0;

                    return (
                        <li key={item.href}>
                            <Link
                                href={item.href}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'venn-press relative flex h-16 flex-col items-center justify-center gap-1 text-2xs font-medium transition-colors',
                                    active
                                        ? 'text-text-strong'
                                        : 'text-text-muted',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200',
                                        active && 'bg-selected',
                                    )}
                                >
                                    <Icon name={item.icon} size={18} />
                                </span>
                                {item.label}
                                {badge > 0 && (
                                    <span className="absolute top-2 left-1/2 ml-2 size-2 rounded-full bg-danger-badge ring-2 ring-surface" />
                                )}
                            </Link>
                        </li>
                    );
                })}
                <li>
                    <button
                        type="button"
                        onClick={onMore}
                        className="venn-press flex h-16 w-full flex-col items-center justify-center gap-1 text-2xs font-medium text-text-muted"
                    >
                        <span className="flex h-7 w-12 items-center justify-center rounded-full">
                            <Icon name="list" size={18} />
                        </span>
                        More
                    </button>
                </li>
            </ul>
        </nav>
    );
}

/** The New button (Ctrl N): add a project. Disabled at the project limit (W11h). */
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
                className="venn-press inline-flex h-10 items-center gap-2 rounded-field bg-brand px-3 text-body font-semibold text-brand-fg shadow-card hover:opacity-90 disabled:opacity-40 disabled:shadow-none md:h-9"
            >
                <Icon name="plus" size={16} />
                <span className="hidden sm:inline">New</span>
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

/** The project and workspace menu (sidebar and top bar). */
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

/** Top bar context: workspace, and the open project as a second step. */
function ProjectSwitcher({
    project,
    label,
}: {
    project?: LayoutProject;
    label: string;
}) {
    const { workspace } = useCurrentUser();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="venn-press hidden min-w-0 items-center gap-2 rounded-control px-2 py-1.5 text-body font-semibold hover:bg-surface-muted sm:inline-flex">
                {project ? (
                    <>
                        <span className="text-text-muted">
                            {workspace?.slug}
                        </span>
                        <span aria-hidden className="text-text-muted">
                            /
                        </span>
                        <span className="flex size-6 items-center justify-center rounded-control bg-surface-muted text-2xs font-semibold">
                            {project.initials}
                        </span>
                        <span className="truncate">{project.name}</span>
                    </>
                ) : (
                    <span className="truncate">{label}</span>
                )}
                <Icon name="updown" size={14} className="text-text-muted" />
            </DropdownMenuTrigger>
            <ProjectMenuItems current={project?.id} />
        </DropdownMenu>
    );
}
