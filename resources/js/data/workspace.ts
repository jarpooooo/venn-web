/**
 * Mock data for W11c–W11k (workspace pages). TODO(real): /api/v1.
 * Product rule: Venn deploys JS/static projects only, alerts go in-app + email.
 */

export type Usage = { label: string; used: number; limit: number };

/** Sidebar usage block (W11c+). Projects 5/5 = W11h limit state. */
export const usage = {
    projects: { label: 'Projects', used: 3, limit: 5 },
    deploys: { label: 'Deploys today', used: 4, limit: 10 },
    oneMinute: { label: '1-minute checks', used: 0, limit: 1 },
} satisfies Record<string, Usage>;

export type DayState = 'up' | 'degraded' | 'down' | 'none' | 'partial';

export type UptimeRow = {
    slug: string;
    name: string;
    sub: string;
    days: DayState[];
    uptime: string | null;
    errorRate: string;
    errorHigh?: boolean;
    p95: string;
    status: 'live' | 'alert';
};

const days = (
    marks: Partial<Record<number, DayState>>,
    fill: DayState = 'up',
) => Array.from({ length: 30 }, (_, i) => marks[i + 1] ?? fill);

export const uptimeRows: UptimeRow[] = [
    {
        slug: 'invoice-desk',
        name: 'invoice-desk',
        sub: 'invoice-desk.vercel.app',
        days: days({ 9: 'degraded', 30: 'down' }),
        uptime: '99.82%',
        errorRate: '4.2%',
        errorHigh: true,
        p95: '612 ms',
        status: 'alert',
    },
    {
        slug: 'meetup-planner',
        name: 'meetup-planner',
        sub: 'meetup-planner.vercel.app',
        days: days({}),
        uptime: '99.99%',
        errorRate: '0.2%',
        p95: '280 ms',
        status: 'live',
    },
    {
        slug: 'recipe-box',
        name: 'recipe-box',
        sub: 'recipe-box.vercel.app',
        days: days({ 21: 'degraded' }),
        uptime: '99.97%',
        errorRate: '0.1%',
        p95: '340 ms',
        status: 'live',
    },
    {
        slug: 'catatan-harian',
        name: 'catatan-harian',
        sub: 'Staging only · deployed just now',
        days: days({ 30: 'partial' }, 'none'),
        uptime: null,
        errorRate: '0.1%',
        p95: '190 ms',
        status: 'live',
    },
];

export const workspaceHealth =
    'Workspace 99.94% · error rate 0.8% · p95 612 ms';

export const alertRules = [
    {
        id: 'err',
        title: 'Error rate above 4% for 5 min',
        via: 'In-app and email',
        on: true,
    },
    {
        id: 'p95',
        title: 'p95 latency above 1 s for 10 min',
        via: 'Email',
        on: true,
    },
    { id: 'deploy', title: 'Deploy failed', via: 'In-app and email', on: true },
    {
        id: 'weekly',
        title: 'Weekly uptime report',
        via: 'Email, Mondays 09:00',
        on: false,
    },
];

export const recentIncidents = [
    {
        id: 'inc_err_4',
        title: 'Error rate above 4%',
        sub: 'invoice-desk · started 12 min ago',
        open: true,
    },
    {
        id: 'inc_p95',
        title: 'p95 latency above 1 s',
        sub: 'recipe-box · 9 days ago · lasted 18 min',
        open: false,
    },
    {
        id: 'inc_err_old',
        title: 'Error rate above 4%',
        sub: 'invoice-desk · 21 days ago · lasted 6 min',
        open: false,
    },
];

export type WorkspaceDeployment = {
    id: string;
    version: string;
    message: string;
    tag?: 'Current' | 'Last stable';
    project: string;
    environment: 'Production' | 'Staging' | 'Preview';
    status: 'live' | 'alert' | 'failed' | 'superseded';
    branch: string;
    commit: string;
    when: string;
    by: string;
};

export const allDeployments: WorkspaceDeployment[] = [
    {
        id: 'd1',
        version: 'v1.9.0-rc1',
        message: 'Reports page, first pass',
        project: 'invoice-desk',
        environment: 'Staging',
        status: 'live',
        branch: 'feature/reports',
        commit: 'a7d44b2',
        when: 'just now',
        by: 'Fajar',
    },
    {
        id: 'd2',
        version: 'v0.1.0',
        message: 'First staging deploy',
        project: 'catatan-harian',
        environment: 'Staging',
        status: 'live',
        branch: 'main',
        commit: 'a91c2e0',
        when: 'just now',
        by: 'Fajar',
    },
    {
        id: 'd3',
        version: 'v1.8.2',
        message: 'Fix payment retry',
        tag: 'Current',
        project: 'invoice-desk',
        environment: 'Production',
        status: 'alert',
        branch: 'main',
        commit: '3bc7875',
        when: '14 min ago',
        by: 'Fajar',
    },
    {
        id: 'd4',
        version: 'v2.3.0',
        message: 'Import recipes from a link',
        tag: 'Current',
        project: 'recipe-box',
        environment: 'Production',
        status: 'live',
        branch: 'main',
        commit: '5d0e2a1',
        when: '2h ago',
        by: 'Fajar',
    },
    {
        id: 'd5',
        version: 'v0.9.4',
        message: 'RSVP reminders',
        tag: 'Current',
        project: 'meetup-planner',
        environment: 'Production',
        status: 'live',
        branch: 'main',
        commit: 'c47b9f3',
        when: '1 day ago',
        by: 'Fajar',
    },
    {
        id: 'd6',
        version: 'v1.8.1',
        message: 'Add invoice export',
        tag: 'Last stable',
        project: 'invoice-desk',
        environment: 'Production',
        status: 'superseded',
        branch: 'main',
        commit: '9f21e0c',
        when: '6 days ago',
        by: 'Fajar',
    },
    {
        id: 'd7',
        version: 'v2.2.9',
        message: 'Ingredient units',
        project: 'recipe-box',
        environment: 'Preview',
        status: 'failed',
        branch: 'fix/units',
        commit: '8e21d4b',
        when: '1 week ago',
        by: 'Fajar',
    },
];

export const deploymentTotals = { total: 58, projects: 4 };

export const runtimes = [
    {
        runtime: 'Node.js',
        version: '22.12.0 LTS',
        usedBy: 'invoice-desk',
        support: 'Security fixes until Apr 2027',
        eol: false,
    },
    {
        runtime: 'Node.js',
        version: '22.12.0 LTS',
        usedBy: 'meetup-planner',
        support: 'Security fixes until Apr 2027',
        eol: false,
    },
    {
        runtime: 'Node.js',
        version: '20.18.1',
        usedBy: 'catatan-harian',
        support: 'Ended Apr 2026',
        eol: true,
    },
    {
        runtime: 'Static',
        version: '—',
        usedBy: 'recipe-box',
        support: 'No runtime to update',
        eol: false,
    },
];

export const runtimeDefaults = [
    { label: 'Node.js', value: '22 LTS' },
    { label: 'Package manager', value: 'npm 10' },
    { label: 'Build output', value: 'dist/' },
    { label: 'Static sites', value: 'No build' },
];

export type Repo = {
    owner: string;
    name: string;
    stack: string;
    updated: string;
    onVenn: boolean;
    /** Venn only deploys JS/static projects. */
    supported: boolean;
};

export const githubAccount = 'fajar-dev';

export const repos: Repo[] = [
    {
        owner: 'fajar-dev',
        name: 'kas-warung',
        stack: 'Python',
        updated: '2 days ago',
        onVenn: false,
        supported: false,
    },
    {
        owner: 'fajar-dev',
        name: 'portfolio-2026',
        stack: 'Next.js',
        updated: '5 days ago',
        onVenn: false,
        supported: true,
    },
    {
        owner: 'fajar-dev',
        name: 'laporan-pkl',
        stack: 'Static HTML',
        updated: '3 weeks ago',
        onVenn: false,
        supported: true,
    },
    {
        owner: 'fajar-dev',
        name: 'catatan-harian',
        stack: 'Node.js',
        updated: 'just now',
        onVenn: true,
        supported: true,
    },
    {
        owner: 'fajar-dev',
        name: 'invoice-desk',
        stack: 'React',
        updated: '14 min ago',
        onVenn: true,
        supported: true,
    },
    {
        owner: 'fajar-dev',
        name: 'recipe-box',
        stack: 'Astro',
        updated: '2h ago',
        onVenn: true,
        supported: true,
    },
    {
        owner: 'fajar-dev',
        name: 'meetup-planner',
        stack: 'Node.js',
        updated: '1 day ago',
        onVenn: true,
        supported: true,
    },
];
