/**
 * Tiny client for /api/v1 (Sanctum stateful session).
 * Sends the XSRF cookie Laravel sets on every Inertia page.
 */
export type ApiError = {
    status: number;
    message: string;
    errors: Record<string, string[]>;
    /** Machine code for limits etc. (project_limit, deploy_limit, fast_check_limit). */
    code?: string;
};

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

export async function api<T = unknown>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
): Promise<T> {
    const init: RequestInit = {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrfToken(),
        },
    };

    // GET requests must not carry a body.
    if (method !== 'GET' && body !== undefined) {
        init.body = JSON.stringify(body);
    }

    const res = await fetch(`/api/v1/${path.replace(/^\//, '')}`, init);

    if (res.status === 204) {
        return undefined as T;
    }

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
        throw {
            status: res.status,
            message: json.message ?? 'Something went wrong.',
            errors: json.errors ?? {},
            code: json.code,
        } satisfies ApiError;
    }

    return json as T;
}

export function isApiError(e: unknown): e is ApiError {
    return typeof e === 'object' && e !== null && 'status' in e;
}
