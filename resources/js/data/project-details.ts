import type { Project } from './types';

// Detail W12 Project overview. invoice-desk mengikuti Figma, sisanya diturunkan.

export type ProjectDetails = {
    deploymentUrl: string;
    createdAgo: string;
    createdBy: string;
    branch: string;
    commit: { sha: string; message: string };
    repo: string;
    runtime: string;
    /** Error rate 20 menit terakhir (persen), satu titik per menit */
    errorSeries: number[];
    /** Index titik saat deploy terakhir */
    deployIndex: number;
    threshold: number;
    metrics: {
        requests: string;
        errorRate: string;
        p95: string;
        requestSeries: number[];
        errorSeries: number[];
        p95Series: number[];
    };
    local: {
        runtimeInstalled: boolean;
        serverRunning: boolean;
        lastBuild: { ok: boolean; ago: string };
    };
};

const flat = (v: number, n = 20) =>
    Array.from({ length: n }, (_, i) => v + Math.sin(i * 1.3) * v * 0.15);

const custom: Record<string, Partial<ProjectDetails>> = {
    'invoice-desk': {
        deploymentUrl: 'invoice-desk-v182-k3x9.venn',
        createdAgo: '14 min ago',
        commit: { sha: '3bc7875', message: 'Fix payment retry' },
        runtime: 'Python 3.12',
        errorSeries: [
            0.3, 0.3, 0.25, 0.3, 0.3, 0.28, 0.3, 4.6, 4.8, 4.75, 4.7, 4.7, 4.65,
            4.6, 4.55, 4.5, 4.45, 4.4, 4.3, 4.2,
        ],
        deployIndex: 6,
        metrics: {
            requests: '1,240/min',
            errorRate: '4.2%',
            p95: '612 ms',
            requestSeries: [
                0.5, 0.55, 0.5, 0.52, 0.55, 0.5, 0.53, 0.55, 0.52, 0.55,
            ],
            errorSeries: [
                0.05, 0.05, 0.06, 0.05, 0.08, 0.3, 0.6, 0.75, 0.85, 0.9,
            ],
            p95Series: [0.2, 0.22, 0.2, 0.25, 0.3, 0.45, 0.55, 0.6, 0.62, 0.7],
        },
        local: {
            runtimeInstalled: true,
            serverRunning: false,
            lastBuild: { ok: true, ago: '2h ago' },
        },
    },
};

const runtimes: Record<string, string> = {
    'meetup-planner': 'Node.js 20',
    'recipe-box': 'PHP 8.3',
    'catatan-harian': 'Python 3.12',
};

export function getProjectDetails(p: Project): ProjectDetails {
    const base: ProjectDetails = {
        deploymentUrl: `${p.slug}-${p.version.replace(/\./g, '').replace('v', 'v')}-a1b2.venn`,
        createdAgo: '2h ago',
        createdBy: 'you',
        branch: 'main',
        commit: { sha: '9f21c4e', message: 'Update dependencies' },
        repo: `github.com/venn-demo/${p.slug}`,
        runtime: runtimes[p.slug] ?? 'Node.js 20',
        errorSeries: flat(Math.max(p.errorRate24h, 0.1)),
        deployIndex: 6,
        threshold: 4,
        metrics: {
            requests: '320/min',
            errorRate: `${p.errorRate24h}%`,
            p95: '180 ms',
            requestSeries: p.sparkline,
            errorSeries: p.sparkline,
            p95Series: p.sparkline,
        },
        local: {
            runtimeInstalled: true,
            serverRunning: p.environment === 'Staging',
            lastBuild: { ok: true, ago: '1 day ago' },
        },
    };

    return { ...base, ...custom[p.slug] } as ProjectDetails;
}
