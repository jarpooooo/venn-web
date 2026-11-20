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
        text: 'Django 5.1 with Tailwind 4. Venn warns that Tailwind needs Node.js before it installs anything.',
    },
    {
        no: '02',
        title: 'Run it locally',
        text: 'Python 3.12 and Node 20 go into ~/.venn. The app opens at catatan-harian.test.',
    },
    {
        no: '03',
        title: 'Ship and watch',
        text: 'Deploy to staging from the app or with git push. Alerts link back to the deploy that caused them.',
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
        text: 'Errors start climbing. The web dashboard links the alert to v1.8.2 and its commit, for the whole team.',
        image: 'ship-web',
        tone: 'danger',
    },
    {
        time: '14:13 · Phone',
        title: 'Roll back from anywhere',
        text: 'Open the alert on your phone and roll back to v1.8.1 with Face ID. Production is fine again.',
        image: 'ship-phone',
        tone: 'success',
    },
] as const;

export const monitoringPoints = [
    'Alerts linked to deployments',
    'Roll back from desktop, web or phone',
    'Logs and metrics side by side',
];
