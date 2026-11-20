// Isi W15 Alerts + W16 Incident + W17 Rolled back.

export const resolvedAlerts = [
    {
        title: 'p95 latency above 800 ms',
        project: 'meetup-planner',
        environment: 'Production',
        when: 'resolved 2 days ago',
    },
    {
        title: 'Deploy failed',
        project: 'invoice-desk',
        environment: 'Staging',
        when: 'resolved 3 days ago',
    },
    {
        title: 'Build failed',
        project: 'catatan-harian',
        environment: 'Local',
        when: 'resolved yesterday',
    },
];

export const alertRules = [
    { title: 'Error rate above 4%', when: 'for 1 minute' },
    { title: 'p95 latency above 800 ms', when: 'for 10 minutes' },
    { title: 'Deploy or build failed', when: 'right away' },
];

export const notifyChannels = [
    { id: 'desktop', label: 'Desktop', on: true },
    { id: 'push', label: 'Mobile push', on: true },
    { id: 'email', label: 'Email', on: false },
];

export type TimelineTone = 'danger' | 'warn' | 'deploy' | 'success';

export const incidentTimeline: {
    title: string;
    detail: string;
    when: string;
    tone: TimelineTone;
}[] = [
    {
        title: 'Alert fired',
        detail: 'Error rate stayed above 4% for 1 minute',
        when: '12 min ago',
        tone: 'danger',
    },
    {
        title: 'Error rate started to rise',
        detail: '5xx on POST /api/payments',
        when: '13 min ago',
        tone: 'warn',
    },
    {
        title: 'Deploy v1.8.2 by Fajar',
        detail: 'main · 3bc7875 · Fix payment retry',
        when: '14 min ago',
        tone: 'deploy',
    },
    {
        title: 'v1.8.1 was stable',
        detail: 'Error rate stayed under 0.5%',
        when: '6 days',
        tone: 'success',
    },
];

/** Error rate 60 menit (persen). Deploy di menit ke-46. */
export const hourSeries = [
    0.45, 0.42, 0.4, 0.44, 0.48, 0.45, 0.42, 0.4, 0.38, 0.4, 0.42, 0.45, 0.43,
    0.4, 0.38, 0.36, 0.38, 0.4, 0.42, 0.43, 0.42, 0.4, 0.38, 0.36, 0.35, 0.37,
    0.4, 0.42, 0.44, 0.45, 0.43, 0.4, 0.38, 0.36, 0.36, 0.38, 0.4, 0.41, 0.42,
    0.42, 0.42, 0.41, 0.4, 0.4, 0.4, 0.42, 0.8, 4.4, 4.7, 4.75, 4.8, 4.85, 4.8,
    4.75, 4.7, 4.65, 4.6, 4.5, 4.4, 4.2,
];
export const HOUR_DEPLOY_INDEX = 46;

/** W17: error rate 20 menit setelah rollback (turun dari puncak 4.6%). */
export const rolledBackSeries = [
    0.3, 0.3, 0.28, 0.3, 0.3, 0.3, 4.4, 4.6, 4.6, 4.58, 4.55, 4.55, 4.5, 4.5,
    4.48, 4.45, 4.4, 4.3, 2.4, 1.1,
];
export const ROLLBACK_INDEX = 17;
