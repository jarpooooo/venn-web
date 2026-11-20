// Isi W03 Changelog. `older` = entri tambahan (mock) untuk "Load older updates".

export type ChangeTag = 'New' | 'Improved' | 'Fixed';

export type Release = {
    version: string;
    date: string;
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
            'The first stable release. One app to set up, run and ship projects in any stack, plus Venn Cloud for deploys and a mobile app for monitoring.',
        image: '/img/changelog/v100',
        changes: [
            { tag: 'New', text: 'Desktop app for macOS, Windows and Linux' },
            {
                tag: 'New',
                text: 'Deploy to Venn Cloud from the app or with a push to GitHub',
            },
            {
                tag: 'New',
                text: 'Mobile app for alerts, deployments and rollback',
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
                text: 'Node.js and Python versions show which projects use them',
            },
            {
                tag: 'Improved',
                text: 'Downloads resume after a lost connection',
            },
            {
                tag: 'Fixed',
                text: 'PHP 8.3 not detected when installed with Homebrew',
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
            'The first public build of the desktop app, with Python, PHP and Node.js support.',
        changes: [
            { tag: 'New', text: 'Create a project from a stack in one step' },
            { tag: 'New', text: 'Logs for each running project' },
        ],
    },
];
