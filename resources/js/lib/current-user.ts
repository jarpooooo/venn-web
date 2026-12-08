import { usePage } from '@inertiajs/react';

export type SharedUser = {
    id: string;
    name: string;
    email: string;
    email_verified: boolean;
    email_verified_at: string | null;
    is_admin?: boolean;
};

export type SharedWorkspace = {
    id: string;
    type: 'personal' | 'team';
    name: string;
    slug: string;
};

type AuthProps = {
    auth: { user: SharedUser | null; workspace: SharedWorkspace | null };
};

/** Signed-in user + current workspace from Inertia shared props (HandleInertiaRequests). */
export function useCurrentUser() {
    const { auth } = usePage<AuthProps>().props;
    const user = auth.user;

    return {
        user,
        workspace: auth.workspace,
        initial: (user?.name.trim()[0] ?? '?').toUpperCase(),
    };
}
