/**
 * W21 Privacy, W22 Terms. Text from Figma, adjusted to product rules:
 * alerts are in-app + email only (no mobile push), hosting runs on Vercel.
 */
export type LegalSection = { id: string; title: string; body: string[] };
export type LegalPage = {
    title: string;
    lead: string;
    updated: string;
    sections: LegalSection[];
};

export const legalPages: Record<'privacy' | 'terms', LegalPage> = {
    privacy: {
        title: 'Privacy policy',
        lead: 'What Venn collects, why, and how to remove it. Short version: local projects stay on your computer, and we only see what you deploy or monitor.',
        updated: '12 November 2026',
        sections: [
            {
                id: 'collects',
                title: 'What Venn collects',
                body: [
                    'When you sign up: your name, email address and, if you connect it, your GitHub username.',
                    'When you deploy: the public repository you import, build logs, runtime versions, and request metrics from the running project.',
                    'When you monitor a URL: the address, and the result of each check (status code and response time).',
                ],
            },
            {
                id: 'local',
                title: 'What stays on your computer',
                body: [
                    'Projects you only build and run locally never leave your computer. The desktop app does not send your code, files or installed runtimes anywhere unless you deploy or sign in.',
                ],
            },
            {
                id: 'use',
                title: 'How we use it',
                body: [
                    'To build and run your deploys on Vercel, show logs and metrics, and send the in-app and email alerts you turned on. We do not sell your data, and we do not use your code to train models.',
                ],
            },
            {
                id: 'keep',
                title: 'How long we keep it',
                body: [
                    'Build and runtime logs: 30 days. Checks and metrics: 13 months. Deleted accounts and workspaces are removed within 7 days, backups within 30.',
                ],
            },
            {
                id: 'choices',
                title: 'Your choices',
                body: [
                    'Delete your account from Settings at any time. Turn in-app and email alerts on or off in Account settings.',
                ],
            },
            {
                id: 'contact',
                title: 'Contact',
                body: [
                    'Questions about privacy go to privacy@venn.dev. We reply within 2 working days.',
                ],
            },
        ],
    },
    terms: {
        title: 'Terms of use',
        lead: 'The rules for using the Venn desktop app and Venn on the web. Written to be read, not skimmed past.',
        updated: '12 November 2026',
        sections: [
            {
                id: 'using',
                title: 'Using Venn',
                body: [
                    'The desktop app is free for local projects. Deploys, metrics and alerts need an account. Each workspace has limits: 5 projects, 10 deploys a day, and one project on 1-minute checks.',
                ],
            },
            {
                id: 'account',
                title: 'Your account',
                body: [
                    'Keep your sign-in details safe. You are responsible for what happens in workspaces you own.',
                ],
            },
            {
                id: 'code',
                title: 'Your code stays yours',
                body: [
                    'You keep all rights to the code and data you deploy. You give Venn permission to store and run it only to provide the service. Venn deploys public GitHub repositories only.',
                ],
            },
            {
                id: 'acceptable-use',
                title: 'Acceptable use',
                body: [
                    'Do not use Venn for phishing, malware, spam, or attacks on other systems. Do not host content that breaks the law or puts other people at risk. Do not point the URL monitor at systems you are not allowed to check. We may suspend a project that does, and report it where the law asks us to.',
                    'To report a project, use the report form.',
                ],
            },
            {
                id: 'ending',
                title: 'Ending your account',
                body: [
                    'You can delete your account from Settings. We may close accounts that break these terms after giving notice, except in urgent cases.',
                ],
            },
            {
                id: 'changes',
                title: 'Changes to these terms',
                body: [
                    'When the terms change, we post the new version here and email workspace owners 30 days before it applies.',
                ],
            },
            {
                id: 'contact',
                title: 'Contact',
                body: ['Questions about these terms go to legal@venn.dev.'],
            },
        ],
    },
};
