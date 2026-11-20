import type { Deployment } from './types';

export const recentDeployments: Deployment[] = [
    {
        id: 'dep_182',
        project: 'invoice-desk',
        version: 'v1.8.2',
        environment: 'Production',
        status: 'alert',
        when: '14 min ago',
    },
    {
        id: 'dep_010',
        project: 'catatan-harian',
        version: 'v0.1.0',
        environment: 'Staging',
        status: 'live',
        when: 'just now',
    },
    {
        id: 'dep_230',
        project: 'recipe-box',
        version: 'v2.3.0',
        environment: 'Production',
        status: 'live',
        when: '2h ago',
    },
];
