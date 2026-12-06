// Teks W01 Landing.

export const platforms: {
    id: 'macos' | 'windows' | 'linux';
    name: string;
    detail: string;
    file: string;
}[] = [
    {
        id: 'macos',
        name: 'macOS',
        detail: 'Apple silicon & Intel · 12+',
        file: '.dmg · 142 MB',
    },
    {
        id: 'windows',
        name: 'Windows',
        detail: 'x64 & ARM64 · 10 and 11',
        file: '.exe · 128 MB',
    },
    {
        id: 'linux',
        name: 'Linux',
        detail: 'x64 · Ubuntu, Debian, Fedora',
        file: '.deb · .rpm · .AppImage',
    },
];

export const howSteps = [
    {
        no: '01',
        title: 'Pick a stack',
        text: 'Next.js 15 with Tailwind 4. Venn checks that everything runs on Node.js 22 before it installs anything.',
    },
    {
        no: '02',
        title: 'Run it locally',
        text: 'Node.js 22 goes into ~/.venn. The app opens at catatan-harian.test.',
    },
    {
        no: '03',
        title: 'Ship and watch',
        text: 'Press Deploy in the web dashboard. Alerts link back to the deploy that caused them.',
    },
];

export const shipSteps = [
    {
        time: '14:00 · Desktop',
        title: 'Ship it from the app',
        text: 'Fix the payment retry, run invoice-desk on localhost, then press Deploy. v1.8.2 goes to production.',
        image: 'ship-desktop',
        tone: 'success',
    },
    {
        time: '14:02 · Web',
        title: 'The alert points at the deploy',
        text: 'Checks start failing. The dashboard and an email link the alert to v1.8.2, and you roll back to v1.8.1 from there.',
        image: 'ship-web',
        tone: 'danger',
    },
] as const;

export const monitoringPoints = [
    'Alerts linked to deployments',
    'Alerts in the dashboard and by email',
    'Logs and metrics side by side',
];
