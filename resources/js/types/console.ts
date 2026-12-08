/** Shapes of the dashboard props (app/Http/Resources/*, ConsoleController). */

export type ProjectState =
    | 'pending'
    | 'paused'
    | 'suspended'
    | 'never_deployed'
    | 'healthy'
    | 'degraded'
    | 'down'
    | 'building';

export type DeploymentStatus =
    | 'queued'
    | 'building'
    | 'ready'
    | 'failed'
    | 'rolled_back';

export type ConsoleDeployment = {
    id: string;
    project?: { id: string; name: string };
    environment: 'production' | 'staging';
    branch: string;
    commit_sha: string | null;
    status: DeploymentStatus;
    url: string | null;
    queue_ahead: number | null;
    triggered_by?: string | null;
    rolled_back_from: boolean;
    created_at: string;
    finished_at: string | null;
};

export type ConsoleProject = {
    id: string;
    name: string;
    initials: string;
    source: 'github' | 'url';
    url: string | null;
    repo: string | null;
    node_version: string | null;
    branch: string | null;
    environment: 'production' | 'staging' | null;
    status: string;
    state: ProjectState;
    monitoring: {
        interval_minutes: number;
        alert_failed_checks: number;
        paused: boolean;
    };
    last_check_at: string | null;
    /** Address visitors reach now (URL monitor, or newest live deploy). */
    live_url: string | null;
    deployments_count?: number;
    latest_deployment: ConsoleDeployment | null;
    /** Set when Venn took the project down after an abuse report. */
    suspended_at: string | null;
    created_at: string;
};

export type ConsoleIncident = {
    id: string;
    title: string;
    status: 'open' | 'acknowledged' | 'resolved';
    project?: { id: string; name: string };
    deployment_id?: string | null;
    started_at: string;
    acknowledged_at: string | null;
    resolved_at: string | null;
};

export type ConsoleCheck = {
    id: string;
    checked_at: string;
    ok: boolean;
    status_code: number | null;
    response_time_ms: number | null;
    error: string | null;
};

export type Usage = {
    projects: { used: number; limit: number };
    deploys: { used: number; limit: number; resets_at: string };
    fast_checks: { used: number; limit: number };
};

export type ConsoleShared = {
    usage: Usage;
    projects: { id: string; name: string; initials: string }[];
    workspaces: { id: string; name: string; slug: string; type: string }[];
    openIncidents: number;
} | null;

/** "3 min ago", "2h ago", "6 days ago" from an ISO time. */
export function ago(iso: string | null | undefined): string {
    if (!iso) {
        return 'never';
    }

    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);

    if (s < 60) {
        return 'just now';
    }

    if (s < 3600) {
        return `${Math.floor(s / 60)} min ago`;
    }

    if (s < 86400) {
        return `${Math.floor(s / 3600)}h ago`;
    }

    const d = Math.floor(s / 86400);

    return d === 1 ? '1 day ago' : `${d} days ago`;
}

/** What to show as the project address: live URL, else the repo. */
export function projectAddress(p: ConsoleProject): string {
    return (p.live_url ?? p.repo ?? '').replace(/^https?:\/\//, '');
}
