import type { Environment } from './types';

// W13 Deployments. 6 baris teratas invoice-desk dari Figma, sisanya dibuat otomatis.

export type DeployStatus =
    | 'live'
    | 'alert'
    | 'superseded'
    | 'failed'
    | 'building'
    | 'queued';

export type DeployRow = {
    version: string;
    message: string;
    environment: Environment;
    status: DeployStatus;
    branch: string;
    sha: string;
    when: string;
    by: string;
    tag?: 'Current' | 'Last stable';
};

const invoiceDesk: DeployRow[] = [
    {
        version: 'v1.9.0-rc1',
        message: 'Reports page, first pass',
        environment: 'Staging',
        status: 'live',
        branch: 'feature/reports',
        sha: 'a7d44b2',
        when: 'just now',
        by: 'Fajar',
    },
    {
        version: 'v1.8.2',
        message: 'Fix payment retry',
        environment: 'Production',
        status: 'alert',
        branch: 'main',
        sha: '3bc7875',
        when: '14 min ago',
        by: 'Fajar',
        tag: 'Current',
    },
    {
        version: 'v1.8.1',
        message: 'Add invoice export',
        environment: 'Production',
        status: 'superseded',
        branch: 'main',
        sha: '9f21e0c',
        when: '6 days ago',
        by: 'Fajar',
        tag: 'Last stable',
    },
    {
        version: 'v1.8.0',
        message: 'Customer search',
        environment: 'Production',
        status: 'superseded',
        branch: 'main',
        sha: '51c8a33',
        when: '2 weeks ago',
        by: 'Fajar',
    },
    {
        version: 'v1.7.9',
        message: 'Fix PDF totals',
        environment: 'Staging',
        status: 'failed',
        branch: 'fix/pdf',
        sha: 'e03b91f',
        when: '3 weeks ago',
        by: 'Fajar',
    },
    {
        version: 'v1.7.8',
        message: 'Tax rate setting',
        environment: 'Production',
        status: 'superseded',
        branch: 'main',
        sha: '7b60d19',
        when: '3 weeks ago',
        by: 'Fajar',
    },
];

const messages = [
    'Update dependencies',
    'Faster invoice list',
    'Fix date format on receipts',
    'Add currency setting',
    'Refactor mail jobs',
    'Improve login rate limit',
    'Clean up old migrations',
    'Add CSV import',
    'Fix rounding on totals',
    'Dark mode for PDF preview',
];

const pseudoSha = (n: number) =>
    ((n * 2654435761) >>> 0).toString(16).padStart(8, '0').slice(0, 7);

/** 18 deploy lama supaya total 24, seperti di desain. */
function older(start: number): DeployRow[] {
    return Array.from({ length: 18 }, (_, i) => {
        // v1.7.7, v1.7.6 ... v1.7.0, v1.6.9 ...
        const n = 77 - i;

        return {
            version: `v1.${Math.floor(n / 10)}.${n % 10}`,
            message: messages[i % messages.length],
            environment: i % 4 === 1 ? 'Staging' : 'Production',
            status: i % 7 === 3 ? 'failed' : 'superseded',
            branch: i % 4 === 1 ? 'develop' : 'main',
            sha: pseudoSha(start + i),
            when: `${4 + Math.floor(i / 2)} weeks ago`,
            by: i % 5 === 2 ? 'Rani' : 'Fajar',
        } satisfies DeployRow;
    });
}

export function getDeployments(slug: string, version: string): DeployRow[] {
    if (slug === 'invoice-desk') {
        return [...invoiceDesk, ...older(1)];
    }

    return [
        {
            version,
            message: 'Latest release',
            environment: 'Production',
            status: 'live',
            branch: 'main',
            sha: pseudoSha(slug.length * 31),
            when: '2h ago',
            by: 'Fajar',
            tag: 'Current',
        },
        ...older(slug.length * 7).slice(0, 9),
    ];
}

export const DEPLOY_PAGE = 6;
