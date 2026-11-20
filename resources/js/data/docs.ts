// Isi W05 Docs. Hanya "Your first project" yang ada isinya di desain.

export type DocLine =
    | { kind: 'cmd'; text: string }
    | { kind: 'ok'; text: string }
    | { kind: 'out'; text: string };

export type DocBlock =
    | { type: 'p'; text: string }
    | { type: 'code'; title: string; lines: DocLine[] }
    | { type: 'note'; title: string; text: string }
    | { type: 'links'; items: { label: string; slug: string }[] };

export type DocSection = {
    id: string;
    title: string;
    numbered?: boolean;
    blocks: DocBlock[];
};

export type DocPage = {
    slug: string;
    title: string;
    group: string;
    lead?: string;
    sections?: DocSection[];
};

export const docGroups: {
    title: string;
    pages: { slug: string; title: string }[];
}[] = [
    {
        title: 'Getting started',
        pages: [
            { slug: 'install', title: 'Install Venn' },
            { slug: 'your-first-project', title: 'Your first project' },
            { slug: 'pick-a-stack', title: 'Pick a stack' },
            { slug: 'runtimes', title: 'Runtimes' },
        ],
    },
    {
        title: 'Deploy',
        pages: [
            { slug: 'sign-in', title: 'Sign in to Venn Cloud' },
            { slug: 'deploy-from-the-app', title: 'Deploy from the app' },
            { slug: 'deploy-from-git', title: 'Deploy from Git' },
            { slug: 'environment-variables', title: 'Environment variables' },
            { slug: 'roll-back', title: 'Roll back' },
        ],
    },
    {
        title: 'Monitor',
        pages: [
            { slug: 'logs', title: 'Logs' },
            { slug: 'alerts', title: 'Alerts' },
            { slug: 'incidents', title: 'Incidents' },
            { slug: 'mobile-app', title: 'Mobile app' },
        ],
    },
];

export const DEFAULT_DOC = 'your-first-project';

const firstProject: DocPage = {
    slug: 'your-first-project',
    title: 'Your first project',
    group: 'Getting started',
    lead: 'Make a project, run it on your machine, then put it online. This takes about five minutes if your runtimes are already installed.',
    sections: [
        {
            id: 'create-the-project',
            title: 'Create the project',
            numbered: true,
            blocks: [
                {
                    type: 'p',
                    text: 'Open a terminal in the folder where you keep your code. Venn asks for a stack and checks that the runtimes it needs are there.',
                },
                {
                    type: 'code',
                    title: 'Terminal',
                    lines: [
                        {
                            kind: 'cmd',
                            text: 'venn init shop-api --stack laravel',
                        },
                        { kind: 'ok', text: 'PHP 8.3 found' },
                        { kind: 'ok', text: 'Composer 2.7 found' },
                        { kind: 'ok', text: 'Created shop-api/' },
                    ],
                },
            ],
        },
        {
            id: 'run-it-locally',
            title: 'Run it locally',
            numbered: true,
            blocks: [
                {
                    type: 'p',
                    text: 'Start the dev server from the project folder. Logs show up in the terminal and in the Logs tab of the desktop app.',
                },
                {
                    type: 'code',
                    title: 'Terminal',
                    lines: [
                        { kind: 'cmd', text: 'cd shop-api' },
                        { kind: 'cmd', text: 'venn dev' },
                        { kind: 'out', text: 'Local  http://localhost:8000' },
                    ],
                },
                {
                    type: 'note',
                    title: 'Note',
                    text: 'Venn reads your .env file on start. Keep secrets there and add them to Venn Cloud before you deploy, or the build will stop with a missing variable.',
                },
            ],
        },
        {
            id: 'deploy',
            title: 'Deploy',
            numbered: true,
            blocks: [
                {
                    type: 'p',
                    text: 'Sign in once, then deploy. Venn builds the project, runs your migrations and gives you a live URL. You can also press Deploy in the desktop app.',
                },
                {
                    type: 'code',
                    title: 'Terminal',
                    lines: [
                        { kind: 'cmd', text: 'venn login' },
                        { kind: 'cmd', text: 'venn deploy' },
                        { kind: 'ok', text: 'Build passed in 48s' },
                        { kind: 'ok', text: 'Live at shop-api.venn.app' },
                    ],
                },
            ],
        },
        {
            id: 'next-steps',
            title: 'Next steps',
            blocks: [
                {
                    type: 'links',
                    items: [
                        {
                            label: 'Add environment variables',
                            slug: 'environment-variables',
                        },
                        { label: 'Set up alerts', slug: 'alerts' },
                        { label: 'Roll back a deploy', slug: 'roll-back' },
                    ],
                },
            ],
        },
    ],
};

export const docPages: Record<string, DocPage> = {
    [firstProject.slug]: firstProject,
};

/** Semua halaman berurutan, untuk Previous / Next */
export const docOrder = docGroups.flatMap((g) =>
    g.pages.map((p) => ({ ...p, group: g.title })),
);

export function findDoc(slug: string): DocPage | null {
    if (docPages[slug]) {
        return docPages[slug];
    }

    const meta = docOrder.find((p) => p.slug === slug);

    return meta
        ? { slug: meta.slug, title: meta.title, group: meta.group }
        : null;
}
