/**
 * Mock data for W14b Metrics, W14c Runtimes and W24 Project settings.
 * JS/static projects only (product rule). TODO(real): /api/v1/projects/{id}/metrics etc.
 */

/** Smooth-ish noise around `base`, optional jump after `jumpAt`. */
function series(
    n: number,
    base: number,
    wobble: number,
    jumpAt?: number,
    jumpTo?: number,
) {
    return Array.from({ length: n }, (_, i) => {
        const v = jumpAt !== undefined && i >= jumpAt ? (jumpTo ?? base) : base;

        return Math.max(0, Math.min(1, v + Math.sin(i * 1.7) * wobble));
    });
}

export const METRIC_POINTS = 36;
export const DEPLOY_AT = 31;

export const metricRanges = ['1h', '6h', '24h', '7d'] as const;
export type MetricRange = (typeof metricRanges)[number];

export const xLabelsFor: Record<MetricRange, string[]> = {
    '1h': ['1h ago', '40 min ago', '20 min ago', 'Now'],
    '6h': ['6h ago', '4h ago', '2h ago', 'Now'],
    '24h': ['24h ago', '16h ago', '8h ago', 'Now'],
    '7d': ['7d ago', '5d ago', '2d ago', 'Now'],
};

export const metrics = {
    alerting: {
        requests: {
            value: '1,240/min',
            note: '+3% vs previous 6h',
            points: series(METRIC_POINTS, 0.5, 0.06),
        },
        errorRate: {
            value: '4.2%',
            note: 'was 0.3% before v1.8.2',
            points: series(METRIC_POINTS, 0.08, 0.01, DEPLOY_AT + 1, 0.82),
            threshold: 0.72,
        },
        p95: {
            value: '612 ms',
            note: 'was 240 ms before v1.8.2',
            points: series(METRIC_POINTS, 0.25, 0.02, DEPLOY_AT + 1, 0.62),
        },
        memory: {
            value: '312 MB',
            note: 'of 512 MB limit',
            points: series(METRIC_POINTS, 0.55, 0.02),
        },
    },
    healthy: {
        requests: {
            value: '380/min',
            note: '-1% vs previous 6h',
            points: series(METRIC_POINTS, 0.45, 0.05),
        },
        errorRate: {
            value: '0.2%',
            note: 'below the 4% alert',
            points: series(METRIC_POINTS, 0.06, 0.02),
            threshold: 0.72,
        },
        p95: {
            value: '280 ms',
            note: 'steady',
            points: series(METRIC_POINTS, 0.3, 0.03),
        },
        memory: {
            value: '148 MB',
            note: 'of 512 MB limit',
            points: series(METRIC_POINTS, 0.3, 0.02),
        },
    },
};

export const errorRoutes = [
    {
        route: 'POST /api/payments/retry',
        requests: '4,120',
        errorRate: '11.8%',
        high: true,
        p95: '1.21 s',
    },
    {
        route: 'GET /invoices/:id/pdf',
        requests: '2,904',
        errorRate: '0.4%',
        high: false,
        p95: '690 ms',
    },
    {
        route: 'GET /api/invoices',
        requests: '18,450',
        errorRate: '0.2%',
        high: false,
        p95: '184 ms',
    },
];

export const projectRuntime = {
    summary: 'runs Node.js 22, pinned by .nvmrc in the repo.',
    environments: [
        {
            env: 'Production',
            runtime: 'Node.js 22.12.0',
            pinnedBy: '.nvmrc',
            checked: '14 min ago · deploy v1.8.2',
            status: 'match' as const,
        },
        {
            env: 'Staging',
            runtime: 'Node.js 22.12.0',
            pinnedBy: '.nvmrc',
            checked: 'just now · v1.9.0-rc1',
            status: 'match' as const,
        },
        {
            env: 'This computer',
            runtime: 'Node.js 22.12.0',
            pinnedBy: 'Venn desktop app',
            checked: '2h ago',
            status: 'desktop' as const,
        },
    ],
    update: {
        version: 'Node.js 24.11.0 LTS',
        body: 'Node.js 22 gets security fixes until April 2027, so nothing breaks if you stay. To move up, change .nvmrc and deploy to Staging first.',
    },
    packageFile: 'package.json',
    packageCount: 31,
    packages: [
        { name: 'react', from: '19.1.0', to: '19.2.0', kind: 'Minor' as const },
        {
            name: 'vite',
            from: '6.3.5',
            to: '7.1.2',
            kind: 'Breaking changes' as const,
        },
        { name: 'zod', from: '3.25.0', to: '3.25.76', kind: 'Patch' as const },
    ],
};

export const projectSource: Record<
    string,
    { repo: string | null; branch: string | null }
> = {
    'invoice-desk': { repo: 'venn-demo/invoice-desk', branch: 'main' },
    'meetup-planner': { repo: 'venn-demo/meetup-planner', branch: 'main' },
    'recipe-box': { repo: 'venn-demo/recipe-box', branch: 'main' },
    'catatan-harian': { repo: 'venn-demo/catatan-harian', branch: 'main' },
};
