import type { IconName } from '@/lib/icon-map';

export type NavLink = { label: string; href: string };
export type AppNavItem = NavLink & {
    icon: IconName;
    badge?: number;
    /** Aktif hanya kalau URL persis sama */
    exact?: boolean;
};

// Navbar website (W01 Nav)
export const siteNav: NavLink[] = [
    { label: 'Download', href: '/download' },
    { label: 'Changelog', href: '/changelog' },
    { label: 'Docs', href: '/docs' },
    { label: 'Contact', href: '/contact' },
];

// Footer website (W01 Footer)
export const footerColumns: { title: string; links: NavLink[] }[] = [
    {
        title: 'Product',
        links: [
            { label: 'Download', href: '/download' },
            { label: 'Changelog', href: '/changelog' },
            { label: 'Mobile app', href: '/download#mobile' },
            { label: 'Supported stacks', href: '/#stacks' },
        ],
    },
    {
        title: 'Docs',
        links: [
            { label: 'Getting started', href: '/docs/your-first-project' },
            { label: 'Deploy', href: '/docs/deploy-from-the-app' },
            { label: 'Monitor', href: '/docs/logs' },
            { label: 'CLI reference', href: '/docs#cli' },
        ],
    },
    {
        title: 'Company',
        links: [
            { label: 'Contact', href: '/contact' },
            { label: 'About', href: '/about' },
            { label: 'Brand', href: '/brand' },
            { label: 'Privacy', href: '/privacy' },
            { label: 'Terms', href: '/terms' },
            { label: 'Report a project', href: '/report' },
        ],
    },
];

// Sidebar dashboard (W11)
export const appNav: AppNavItem[] = [
    { label: 'Projects', href: '/projects', icon: 'folder' },
    { label: 'Deployments', href: '/deployments', icon: 'deploy' },
    { label: 'Monitoring', href: '/monitoring', icon: 'activity' },
    { label: 'Runtimes', href: '/runtimes', icon: 'cpu' },
    { label: 'Alerts', href: '/alerts', icon: 'bell' },
];

export const appNavFooter: AppNavItem[] = [
    { label: 'Help & docs', href: '/docs', icon: 'help' },
    { label: 'Settings', href: '/settings/workspace', icon: 'cog' },
];

// Sidebar mode proyek (W12-W14)
export const projectNav = (slug: string): AppNavItem[] => [
    {
        label: 'Overview',
        href: `/projects/${slug}`,
        icon: 'layout',
        exact: true,
    },
    {
        label: 'Deployments',
        href: `/projects/${slug}/deployments`,
        icon: 'deploy',
    },
    { label: 'Logs', href: `/projects/${slug}/logs`, icon: 'terminal' },
    { label: 'Metrics', href: `/projects/${slug}/metrics`, icon: 'activity' },
    { label: 'Runtimes', href: `/projects/${slug}/runtimes`, icon: 'cpu' },
    { label: 'Alerts', href: `/projects/${slug}/alerts`, icon: 'bell' },
    { label: 'Settings', href: `/projects/${slug}/settings`, icon: 'cog' },
];
