import type { Alert } from './types';

export const alerts: Alert[] = [
    {
        id: 'alert_1',
        title: 'Error rate above 4%',
        project: 'invoice-desk',
        when: '12 min ago',
        cause: 'Started 2 min after deploy v1.8.2',
        severity: 'critical',
        open: true,
    },
];

export const openAlertCount = alerts.filter((a) => a.open).length;
