import { Head, Link } from '@inertiajs/react';

const copy: Record<number, { title: string; body: string }> = {
    403: { title: 'No access', body: 'You do not have access to this page.' },
    404: {
        title: 'Page not found',
        body: 'This page does not exist or was moved.',
    },
    419: { title: 'Page expired', body: 'Reload the page and try again.' },
    429: { title: 'Too many requests', body: 'Wait a moment, then try again.' },
    500: {
        title: 'Something broke',
        body: 'It is on us. Try again in a moment.',
    },
    503: { title: 'Back soon', body: 'Venn is down for maintenance.' },
};

/** Shown for 403, 404, 419, 429, 500 and 503 instead of the framework page. */
export default function ErrorPage({ status }: { status: number }) {
    const { title, body } = copy[status] ?? copy[500];

    return (
        <>
            <Head title={title} />
            <main className="mx-auto flex min-h-screen max-w-md flex-col items-start justify-center px-6">
                <p className="text-caption font-semibold text-text-muted">
                    {status}
                </p>
                <h1 className="mt-2 text-[28px] font-bold text-text-strong">
                    {title}
                </h1>
                <p className="mt-2 text-body text-text-muted">{body}</p>
                <Link
                    href="/"
                    className="mt-6 inline-flex h-9 items-center rounded-control bg-brand px-4 text-small font-semibold text-brand-fg hover:opacity-90"
                >
                    Go home
                </Link>
            </main>
        </>
    );
}
