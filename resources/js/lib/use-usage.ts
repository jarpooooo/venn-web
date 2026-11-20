import { usePage } from '@inertiajs/react';
import { usage } from '@/data/workspace';

/**
 * Workspace usage against the shared Vercel account limits.
 * Mock switches on any dashboard URL:
 * - `?limit=1`      project limit reached (W11h)
 * - `?deploys=full` daily deploy limit reached (W13b)
 * TODO(real): read from /api/v1/me or a usage endpoint.
 */
export function useUsage() {
    const { url } = usePage();
    const q = new URLSearchParams(url.split('?')[1] ?? '');

    return {
        ...usage,
        projects: q.has('limit')
            ? { ...usage.projects, used: usage.projects.limit }
            : usage.projects,
        deploys: q.has('deploys')
            ? { ...usage.deploys, used: usage.deploys.limit }
            : usage.deploys,
    };
}
