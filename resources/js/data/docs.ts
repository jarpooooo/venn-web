// Isi W05 Docs, dua jalur: App (aplikasi desktop, data contoh) dan Web (dashboard, isi nyata).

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

export type DocTrack = 'app' | 'web';

export type DocPage = {
    slug: string;
    track: DocTrack;
    title: string;
    group: string;
    lead?: string;
    sections?: DocSection[];
};

type DocNav = {
    title: string;
    pages: { slug: string; title: string }[];
}[];

export const docTracks: Record<
    DocTrack,
    { label: string; blurb: string; home: string; groups: DocNav }
> = {
    app: {
        label: 'App',
        blurb: 'The Venn desktop app and command line.',
        home: 'your-first-project',
        groups: [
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
                    { slug: 'sign-in', title: 'Sign in to Venn' },
                    {
                        slug: 'deploy-from-the-app',
                        title: 'Deploy from the app',
                    },
                    { slug: 'deploy-from-git', title: 'Deploy from Git' },
                    {
                        slug: 'environment-variables',
                        title: 'Environment variables',
                    },
                    { slug: 'roll-back', title: 'Roll back' },
                ],
            },
            {
                title: 'Monitor',
                pages: [
                    { slug: 'logs', title: 'Logs' },
                    { slug: 'alerts', title: 'Alerts' },
                    { slug: 'incidents', title: 'Incidents' },
                ],
            },
        ],
    },
    web: {
        label: 'Web',
        blurb: 'The Venn website and dashboard.',
        home: 'create-an-account',
        groups: [
            {
                title: 'Getting started',
                pages: [
                    { slug: 'create-an-account', title: 'Create an account' },
                    {
                        slug: 'workspaces-and-limits',
                        title: 'Workspaces and limits',
                    },
                ],
            },
            {
                title: 'Projects',
                pages: [
                    { slug: 'import-from-github', title: 'Import from GitHub' },
                    { slug: 'monitor-a-url', title: 'Monitor a URL' },
                    { slug: 'deploy-a-project', title: 'Deploy a project' },
                ],
            },
            {
                title: 'Monitor',
                pages: [
                    {
                        slug: 'alerts-and-incidents',
                        title: 'Alerts and incidents',
                    },
                ],
            },
            {
                title: 'Account',
                pages: [
                    { slug: 'export-and-delete', title: 'Export and delete' },
                ],
            },
        ],
    },
};

export const DEFAULT_DOC = 'your-first-project';

const firstProject: DocPage = {
    slug: 'your-first-project',
    track: 'app',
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
                            text: 'venn init shop-web --stack nextjs',
                        },
                        { kind: 'ok', text: 'Node.js 22 found' },
                        { kind: 'ok', text: 'npm 10 found' },
                        { kind: 'ok', text: 'Created shop-web/' },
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
                        { kind: 'cmd', text: 'cd shop-web' },
                        { kind: 'cmd', text: 'venn dev' },
                        { kind: 'out', text: 'Local  http://localhost:3000' },
                    ],
                },
                {
                    type: 'note',
                    title: 'Note',
                    text: 'Venn reads your .env file on start. Keep secrets there and add them to the project in the dashboard before you deploy, or the build will stop with a missing variable.',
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

const webPages: DocPage[] = [
    {
        slug: 'create-an-account',
        track: 'web',
        title: 'Create an account',
        group: 'Getting started',
        lead: 'You need an account to import projects, deploy and get alerts. Sign up takes about a minute.',
        sections: [
            {
                id: 'sign-up',
                title: 'Sign up',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Enter your name, email and a password of at least 8 characters. Venn emails you a 6 digit code. Type it in to verify your email.',
                    },
                    {
                        type: 'note',
                        title: 'No code?',
                        text: 'Check your spam folder, then press Resend code. You can ask for a new code once a minute.',
                    },
                ],
            },
            {
                id: 'sign-in-with-github',
                title: 'Sign in with GitHub',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Prefer not to type a password? Choose Continue with GitHub on the sign in page, or Sign up with GitHub when you register. Venn reads your public repositories so you can import them later.',
                    },
                ],
            },
            {
                id: 'pick-a-workspace',
                title: 'Pick a workspace',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'The first time you sign in, choose Just me or Team. A workspace holds your projects.',
                    },
                    {
                        type: 'links',
                        items: [
                            {
                                label: 'Workspaces and limits',
                                slug: 'workspaces-and-limits',
                            },
                        ],
                    },
                ],
            },
        ],
    },
    {
        slug: 'workspaces-and-limits',
        track: 'web',
        title: 'Workspaces and limits',
        group: 'Getting started',
        lead: 'A workspace is a container for projects. Each one has a few limits so the service stays fair.',
        sections: [
            {
                id: 'personal-and-team',
                title: 'Personal and team',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'A personal workspace is just you. A team workspace is still owned by one person, and it has no invites yet. You can switch between workspaces from the menu at the top of the sidebar.',
                    },
                ],
            },
            {
                id: 'limits',
                title: 'Limits',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Each workspace can have 5 projects, 10 deploys per day and 1 project that is checked every minute. The sidebar shows how much you have used.',
                    },
                    {
                        type: 'note',
                        title: 'Hit a limit?',
                        text: 'Deploys reset each day. To add a project, delete one you no longer need, or switch to another workspace.',
                    },
                ],
            },
        ],
    },
    {
        slug: 'import-from-github',
        track: 'web',
        title: 'Import from GitHub',
        group: 'Projects',
        lead: 'Import a public repository and Venn deploys it for you. Only JavaScript and static sites work today.',
        sections: [
            {
                id: 'choose-a-repo',
                title: 'Choose a repo',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Press New, then Import from GitHub. Search your public repositories and press Import next to the one you want. Private repositories are not supported yet.',
                    },
                ],
            },
            {
                id: 'pick-a-branch',
                title: 'Pick a branch and environment',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Choose the branch to deploy, usually main, and whether this is production or staging.',
                    },
                ],
            },
            {
                id: 'what-you-get',
                title: 'What you get',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'The project appears in your list. Deploys are manual: nothing ships until you press Deploy. Pushing to GitHub does not deploy by itself.',
                    },
                    {
                        type: 'links',
                        items: [
                            {
                                label: 'Deploy a project',
                                slug: 'deploy-a-project',
                            },
                        ],
                    },
                ],
            },
        ],
    },
    {
        slug: 'monitor-a-url',
        track: 'web',
        title: 'Monitor a URL',
        group: 'Projects',
        lead: 'Watch any public website, even one that Venn did not deploy. Venn checks it on a schedule and tells you when it stops answering.',
        sections: [
            {
                id: 'add-the-url',
                title: 'Add the URL',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Press New, then Monitor a URL. Enter a name and the address, and pick how often to check: every 1, 5, 10 or 30 minutes.',
                    },
                    {
                        type: 'note',
                        title: 'Public addresses only',
                        text: 'Venn refuses addresses on private networks, such as localhost or 192.168.x.x. A site must be reachable from the internet.',
                    },
                ],
            },
            {
                id: 'how-checks-work',
                title: 'How checks work',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'A check asks the site for its page and records the status code and response time. A reply in the 200 range is up. A timeout or an error is down.',
                    },
                    {
                        type: 'p',
                        text: 'Press Check now on the project page to run one right away.',
                    },
                ],
            },
            {
                id: 'when-it-alerts',
                title: 'When it alerts',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'By default Venn opens an incident after 3 failed checks in a row. You can set this between 1 and 10 in project settings.',
                    },
                    {
                        type: 'links',
                        items: [
                            {
                                label: 'Alerts and incidents',
                                slug: 'alerts-and-incidents',
                            },
                        ],
                    },
                ],
            },
        ],
    },
    {
        slug: 'deploy-a-project',
        track: 'web',
        title: 'Deploy a project',
        group: 'Projects',
        lead: 'Press Deploy and Venn builds your repository on Vercel and gives you a live address.',
        sections: [
            {
                id: 'start-a-deploy',
                title: 'Start a deploy',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Open a project and press Deploy. The deploy starts as In queue, moves to Building, then ends as Live or Failed. Logs for each step are on the Logs tab.',
                    },
                ],
            },
            {
                id: 'your-address',
                title: 'Your address',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Every project gets a free address like project-name-workspace.vercel.app. Custom domains are not available yet.',
                    },
                ],
            },
            {
                id: 'cancel-a-deploy',
                title: 'Cancel a deploy',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'While a deploy is queued or building, press Cancel deploy on the Deployments page. A cancelled deploy is kept in the list as Failed, with the log line Cancelled by you, so you can still read its logs.',
                    },
                    {
                        type: 'note',
                        title: 'Deploy limit',
                        text: 'A workspace can start 10 deploys per day. The Deploy button turns off until the limit resets.',
                    },
                ],
            },
        ],
    },
    {
        slug: 'alerts-and-incidents',
        track: 'web',
        title: 'Alerts and incidents',
        group: 'Monitor',
        lead: 'When a project keeps failing, Venn opens an incident and tells you in the dashboard and by email.',
        sections: [
            {
                id: 'where-alerts-show-up',
                title: 'Where alerts show up',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Open alerts appear on the Projects page, in the Alerts tab and in the bell at the top. You also get an email. There are no push notifications yet.',
                    },
                ],
            },
            {
                id: 'work-an-incident',
                title: 'Work an incident',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Open the incident to see its timeline, the failed checks and the deploy that came right before it. Press Acknowledge to say you are on it, and Mark resolved when the site is back.',
                    },
                    {
                        type: 'note',
                        title: 'Resolves itself',
                        text: 'If the next check passes, Venn closes the incident for you.',
                    },
                ],
            },
        ],
    },
    {
        slug: 'export-and-delete',
        track: 'web',
        title: 'Export and delete',
        group: 'Account',
        lead: 'You own your data. Download a copy of a workspace, or delete things you no longer need.',
        sections: [
            {
                id: 'export-a-workspace',
                title: 'Export a workspace',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'In Settings, open Workspace and press Export. You download one JSON file with your projects, deploys, incidents and recent checks.',
                    },
                ],
            },
            {
                id: 'delete-things',
                title: 'Delete things',
                numbered: true,
                blocks: [
                    {
                        type: 'p',
                        text: 'Deleting a project, a workspace or your account also removes the matching project on Vercel. This cannot be undone, so Venn asks you to confirm first.',
                    },
                ],
            },
        ],
    },
];

export const docPages: Record<string, DocPage> = Object.fromEntries(
    [firstProject, ...webPages].map((p) => [p.slug, p]),
);

/** Semua halaman berurutan per jalur, untuk Previous / Next */
export const docOrder = (Object.keys(docTracks) as DocTrack[]).flatMap(
    (track) =>
        docTracks[track].groups.flatMap((g) =>
            g.pages.map((p) => ({ ...p, group: g.title, track })),
        ),
);

export function findDoc(slug: string): DocPage | null {
    if (docPages[slug]) {
        return docPages[slug];
    }

    const meta = docOrder.find((p) => p.slug === slug);

    return meta
        ? {
              slug: meta.slug,
              track: meta.track,
              title: meta.title,
              group: meta.group,
          }
        : null;
}
