import { usePage } from '@inertiajs/react';
import { usage } from '@/data/workspace';

/**
 * Workspace usage against the shared Vercel account limits.
 * Mock: add `?limit=1` to any dashboard URL to see the full state (W11h).
 * TODO(real): read from /api/v1/me or a usage endpoint.
 */
export function useUsage() {
    const { url } = usePage();
    const atLimit = new URLSearchParams(url.split('?')[1] ?? '').has('limit');

    return atLimit
        ? {
              ...usage,
              projects: { ...usage.projects, used: usage.projects.limit },
          }
        : usage;
}
