import { usePage } from '@inertiajs/react';
import type { ConsoleShared, Usage } from '@/types/console';

const EMPTY: Usage = {
    projects: { used: 0, limit: 5 },
    deploys: { used: 0, limit: 10, resets_at: '' },
    fast_checks: { used: 0, limit: 1 },
};

/** Real workspace usage from shared props (WorkspaceLimits on the server). */
export function useUsage(): Usage {
    const { console } = usePage<{ console: ConsoleShared }>().props;

    return console?.usage ?? EMPTY;
}

/** Project switcher list and open-alert count from shared props. */
export function useConsole() {
    const { console } = usePage<{ console: ConsoleShared }>().props;

    return {
        projects: console?.projects ?? [],
        workspaces: console?.workspaces ?? [],
        openIncidents: console?.openIncidents ?? 0,
    };
}
