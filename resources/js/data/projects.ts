import type { HealthSummary, Project } from './types';

// Isi sesuai W11 Projects.
export const projects: Project[] = [
    {
        slug: 'invoice-desk',
        name: 'invoice-desk',
        initials: 'ID',
        domain: 'invoice-desk.venn',
        status: 'alert',
        version: 'v1.8.2',
        environment: 'Production',
        errorRate24h: 4.2,
        sparkline: [0.05, 0.05, 0.06, 0.08, 0.12, 0.25, 0.45, 0.7, 0.9, 1],
    },
    {
        slug: 'meetup-planner',
        name: 'meetup-planner',
        initials: 'MP',
        domain: 'meetup-planner.venn',
        status: 'live',
        version: 'v0.9.4',
        environment: 'Production',
        errorRate24h: 0.2,
        sparkline: [0.5, 0.45, 0.55, 0.5, 0.45, 0.55, 0.5, 0.45, 0.5, 0.5],
    },
    {
        slug: 'recipe-box',
        name: 'recipe-box',
        initials: 'RB',
        domain: 'recipe-box.venn',
        status: 'live',
        version: 'v2.3.0',
        environment: 'Production',
        errorRate24h: 0.1,
        sparkline: [0.5, 0.45, 0.55, 0.5, 0.45, 0.55, 0.5, 0.45, 0.5, 0.5],
    },
    {
        slug: 'catatan-harian',
        name: 'catatan-harian',
        initials: 'CH',
        domain: 'catatan-harian-staging.venn',
        status: 'live',
        version: 'v0.1.0',
        environment: 'Staging',
        errorRate24h: 0.1,
        sparkline: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
    },
];

export const health: HealthSummary = {
    period: 'Last 30 days',
    uptime: '99.94%',
    deployments: '11 / 12 ok',
    errorRate: '0.8%',
    p95: '612 ms',
};
