/** Shapes of the admin panel props (AdminController). */

export type Paged<T> = {
    data: T[];
    meta: {
        page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number;
        to: number;
    };
};

export type AdminUser = {
    id: string;
    name: string;
    email: string;
    initials: string;
    sign_in: 'GitHub' | 'Email';
    verified: boolean;
    is_admin: boolean;
    projects_count: number;
    joined_at: string | null;
    last_active_at: string | null;
};

export type AdminProjectState =
    | 'healthy'
    | 'degraded'
    | 'down'
    | 'building'
    | 'suspended';

export type AdminProject = {
    id: string;
    name: string;
    source: 'github' | 'url';
    address: string | null;
    live_url: string | null;
    state: AdminProjectState;
    created_at: string | null;
};

export type AdminOwner = {
    id: string;
    name: string;
    initials: string;
    email: string;
    workspace: 'personal' | 'team';
};

export type ReportStatus =
    | 'received'
    | 'in_review'
    | 'dismissed'
    | 'taken_down';

export type AdminReport = {
    id: string;
    url: string;
    reason: string;
    reason_label: string;
    status: ReportStatus;
    reporter: string | null;
    project: { id: string; name: string } | null;
    created_at: string | null;
};
