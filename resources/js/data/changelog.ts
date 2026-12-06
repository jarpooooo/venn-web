// Isi W03 Changelog.
// App = data contoh (aplikasi desktop belum ada). Web = riwayat kerja asli dari git log,
// terbaru dulu. `older` = entri tambahan App untuk "Load older updates".

export type ChangeTag = 'New' | 'Improved' | 'Fixed';

export type Release = {
    version: string;
    date: string;
    /** Jam rilis (HH:mm), dipakai di tab Web. */
    time?: string;
    title: string;
    summary: string;
    image?: string;
    changes: { tag: ChangeTag; text: string }[];
};

export const releases: Release[] = [
    {
        version: 'v1.0.0',
        date: '14 Nov 2026',
        title: 'Venn 1.0 is here',
        summary:
            'The first stable release. One app to set up and run JavaScript and static projects, plus a web dashboard to deploy them to Vercel and watch them.',
        image: '/img/changelog/v100',
        changes: [
            { tag: 'New', text: 'Desktop app for macOS, Windows and Linux' },
            {
                tag: 'New',
                text: 'Deploy a public GitHub repo with one click, to a *.vercel.app address',
            },
            {
                tag: 'New',
                text: 'Alerts in the dashboard and by email',
            },
        ],
    },
    {
        version: 'v0.9.0',
        date: '2 Nov 2026',
        title: 'Alerts that point to the deploy',
        summary:
            'When error rate or latency goes over a rule, the alert now shows the deployment that came right before it, with a one-click rollback.',
        image: '/img/changelog/v090',
        changes: [
            {
                tag: 'New',
                text: 'Alert rules for error rate, p95 latency and failed deploys',
            },
            {
                tag: 'New',
                text: 'Incident page with timeline and suggested rollback',
            },
            {
                tag: 'Improved',
                text: 'Notifications can be set per project and per environment',
            },
        ],
    },
    {
        version: 'v0.8.2',
        date: '20 Oct 2026',
        title: 'Runtime manager',
        summary:
            'Install, update and remove runtimes from one page. Each project keeps its own version.',
        changes: [
            {
                tag: 'Improved',
                text: 'Node.js versions show which projects use them',
            },
            {
                tag: 'Improved',
                text: 'Downloads resume after a lost connection',
            },
            {
                tag: 'Fixed',
                text: 'Node.js 22 not detected when installed with Homebrew',
            },
            {
                tag: 'Fixed',
                text: 'Removing a runtime no longer clears its cache folder twice',
            },
        ],
    },
    {
        version: 'v0.8.0',
        date: '5 Oct 2026',
        title: 'Stack picker warnings',
        summary:
            'Venn now checks your language, framework and library choices before creating a project.',
        changes: [
            {
                tag: 'New',
                text: 'Warning when a library needs another runtime, like Tailwind CSS and Node.js',
            },
            { tag: 'New', text: '"No library" option for a plain setup' },
            {
                tag: 'Fixed',
                text: 'Folder names with spaces broke the local address',
            },
        ],
    },
];

export const olderReleases: Release[] = [
    {
        version: 'v0.7.0',
        date: '18 Sep 2026',
        title: 'Local .test addresses',
        summary:
            'Every project now gets its own address on your machine, so you can run several apps side by side.',
        changes: [
            {
                tag: 'New',
                text: 'Automatic project-name.test address with HTTPS',
            },
            {
                tag: 'Improved',
                text: 'Ports are picked for you and remembered',
            },
            {
                tag: 'Fixed',
                text: 'Dev server kept running after closing the app',
            },
        ],
    },
    {
        version: 'v0.6.0',
        date: '1 Sep 2026',
        title: 'Public beta',
        summary:
            'The first public build of the desktop app, with Node.js and static site support.',
        changes: [
            { tag: 'New', text: 'Create a project from a stack in one step' },
            { tag: 'New', text: 'Logs for each running project' },
        ],
    },
];

export const webReleases: Release[] = [
    {
        version: 'Web 0.8',
        date: '7 Dec 2026',
        time: '00:47',
        title: 'Real screenshots, Venn icon, changelog tabs',
        summary:
            'Landing, download and changelog now show the real dashboard instead of mockups, and the browser tab shows the Venn mark.',
        changes: [
            {
                tag: 'New',
                text: 'Changelog has two tabs: App and Web',
            },
            {
                tag: 'Improved',
                text: 'Screenshots are taken from the running dashboard at 2x, light and dark',
            },
            {
                tag: 'Improved',
                text: 'Favicon and home screen icon use the Venn mark',
            },
            {
                tag: 'Improved',
                text: 'One command starts the server, queue worker, scheduler and Vite',
            },
        ],
    },
    {
        version: 'Web 0.7',
        date: '6 Dec 2026',
        time: '22:52',
        title: 'Dashboard redesign',
        summary:
            'A calmer dashboard that works the same on a laptop and a phone, with motion that shows what changed.',
        changes: [
            {
                tag: 'New',
                text: 'Sidebar on desktop, icon rail on tablet, drawer and bottom tabs on phone',
            },
            {
                tag: 'New',
                text: 'Status chips with a label for live, slow, down and building',
            },
            {
                tag: 'Improved',
                text: 'Lists and charts animate in once, and respect reduced motion',
            },
            {
                tag: 'Improved',
                text: 'On a phone, projects come first, above health and alerts',
            },
        ],
    },
    {
        version: 'Web 0.6',
        date: '6 Dec 2026',
        time: '22:28',
        title: 'Faster metrics',
        summary:
            'The 30 day metrics page reads raw check rows instead of grouped queries.',
        changes: [
            {
                tag: 'Improved',
                text: 'Metrics for 30 days: 249 ms down to 11 ms',
            },
            {
                tag: 'Improved',
                text: 'Project list runs 14 queries instead of 18',
            },
            {
                tag: 'New',
                text: 'Tests that fail when a page runs too many queries',
            },
        ],
    },
    {
        version: 'Web 0.5',
        date: '6 Dec 2026',
        time: '18:08',
        title: 'Error reports and updates',
        summary:
            'Errors from the web, API, jobs and scheduler are reported to Sentry. Known vulnerable packages are updated.',
        changes: [
            {
                tag: 'New',
                text: 'Sentry for web, API, queue jobs and scheduler',
            },
            { tag: 'New', text: 'Switch workspace from the sidebar menu' },
            {
                tag: 'Fixed',
                text: 'Security updates for laravel/framework and symfony packages',
            },
            { tag: 'Improved', text: 'Docs for Supervisor and Vercel limits' },
        ],
    },
    {
        version: 'Web 0.4',
        date: '6 Dec 2026',
        time: '15:57',
        title: 'Cleanup and polish',
        summary:
            'Readable addresses, real metrics, and cleanup when you delete things.',
        changes: [
            {
                tag: 'New',
                text: 'Addresses look like project-name-workspace.vercel.app',
            },
            {
                tag: 'New',
                text: 'Cancel a deploy while it is building, and export a workspace',
            },
            {
                tag: 'New',
                text: 'Error pages, sitemap and a watcher for failed jobs',
            },
            {
                tag: 'Improved',
                text: 'Metrics come from real checks, and Node version is detected',
            },
            {
                tag: 'Fixed',
                text: 'Deleting a project, workspace or account also removes its Vercel project',
            },
        ],
    },
    {
        version: 'Web 0.3',
        date: '6 Dec 2026',
        time: '13:56',
        title: 'Real deploys, checks and alerts',
        summary:
            'Venn now deploys a public GitHub repo to Vercel, checks your URLs on a schedule and emails you when one goes down.',
        changes: [
            { tag: 'New', text: 'Deploy to Vercel from the dashboard' },
            { tag: 'New', text: 'Sign in with GitHub and list public repos' },
            { tag: 'New', text: 'Scheduled URL checks and incident emails' },
        ],
    },
    {
        version: 'Web 0.2',
        date: '6 Dec 2026',
        time: '13:01',
        title: 'Real data and limits',
        summary:
            'The API reads the database. Workspaces have limits, and URL checks are guarded against private addresses.',
        changes: [
            {
                tag: 'New',
                text: 'Database backed API, limits per workspace and onboarding',
            },
            { tag: 'New', text: 'Change password page' },
            { tag: 'New', text: 'Demo data and a visual check of every page' },
            {
                tag: 'Fixed',
                text: 'URL checks can no longer reach private network addresses',
            },
        ],
    },
    {
        version: 'Web 0.1',
        date: '20 Nov 2026',
        time: '22:49',
        title: 'First dashboard',
        summary:
            'Sign up and sign in, plus every dashboard page, on top of a mock API.',
        changes: [
            {
                tag: 'New',
                text: 'Sign up with an email code, sign in and password reset',
            },
            {
                tag: 'New',
                text: 'Projects, deployments, logs, metrics, runtimes, alerts and settings pages',
            },
            {
                tag: 'New',
                text: 'API v1 with routes, validation, tests and docs',
            },
        ],
    },
];
