export type ProjectStatus = 'live' | 'alert' | 'building' | 'failed';
export type Environment = 'Production' | 'Staging';

export type Project = {
    slug: string;
    name: string;
    initials: string;
    domain: string;
    status: ProjectStatus;
    version: string;
    environment: Environment;
    errorRate24h: number; // persen
    /** Titik sparkline error rate 24 jam, 0..1 */
    sparkline: number[];
};

export type Deployment = {
    id: string;
    project: string;
    version: string;
    environment: Environment;
    status: ProjectStatus;
    when: string;
};

export type Alert = {
    id: string;
    title: string;
    project: string;
    when: string;
    cause: string;
    severity: 'critical' | 'warning';
    open: boolean;
};

export type Workspace = {
    slug: string;
    kind: 'personal' | 'team';
};

export type User = {
    name: string;
    initial: string;
    note: string;
};

export type HealthSummary = {
    period: string;
    uptime: string;
    deployments: string;
    errorRate: string;
    p95: string;
};
