import { Head, Link } from '@inertiajs/react';
import { runtimeDefaults, runtimes } from '@/data/workspace';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';

/** W11e Runtimes, all projects. Venn deploys JS/static only. TODO(real): GET /api/v1/runtimes. */
export default function Runtimes() {
    const eol = runtimes.find((r) => r.eol);
    const kinds = new Set(runtimes.map((r) => r.runtime)).size;

    return (
        <VennAppLayout title="Runtimes">
            <Head title="Runtimes" />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-body text-text-body">
                    Runtimes your deployed projects use on Vercel. Local
                    runtimes live in the desktop app.
                </p>
                <Link
                    href="/download"
                    className="inline-flex h-9 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                >
                    Open in desktop app
                </Link>
            </div>

            {eol && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-card border border-warn-border bg-warn-surface px-[19px] py-3.5">
                    <div>
                        <p className="text-body font-semibold text-warn-fg">
                            {eol.usedBy} runs Node.js 20, which stopped getting
                            security updates in April 2026.
                        </p>
                        <p className="mt-1 text-small text-text-body">
                            Move it to Node.js 22 LTS before its first
                            production deploy.
                        </p>
                    </div>
                    <Link
                        href={`/projects/${eol.usedBy}`}
                        className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                    >
                        Open {eol.usedBy}
                    </Link>
                </div>
            )}

            <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[15px] font-semibold">In use</h2>
                <p className="text-small text-text-muted">
                    {kinds} runtimes · {runtimes.length} projects
                </p>
            </div>

            <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
                <table className="w-full min-w-[760px] text-left">
                    <thead className="bg-surface-subtle text-caption text-text-muted">
                        <tr>
                            <th className="px-[19px] py-3 font-medium">
                                Runtime
                            </th>
                            <th className="py-3 font-medium">Version</th>
                            <th className="py-3 font-medium">Used by</th>
                            <th className="py-3 font-medium">Support</th>
                            <th className="py-3 font-medium">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {runtimes.map((r) => (
                            <tr
                                key={r.usedBy}
                                className="h-14 border-t border-line"
                            >
                                <td className="px-[19px] text-body font-semibold">
                                    {r.runtime}
                                </td>
                                <td className="font-mono text-small text-text-body">
                                    {r.version}
                                </td>
                                <td className="text-body font-medium">
                                    <Link
                                        href={`/projects/${r.usedBy}`}
                                        className="hover:underline"
                                    >
                                        {r.usedBy}
                                    </Link>
                                </td>
                                <td className="text-body text-text-body">
                                    {r.support}
                                </td>
                                <td>
                                    <span
                                        className={cn(
                                            'rounded-control px-2 py-[3px] text-caption font-semibold',
                                            r.eol
                                                ? 'bg-warn-surface text-warn-fg'
                                                : 'bg-tag-new-bg text-tag-new-fg',
                                        )}
                                    >
                                        {r.eol ? 'End of life' : 'Supported'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold">
                    Defaults for new projects
                </h2>
                {/* TODO(real): edit workspace defaults */}
                <button
                    type="button"
                    className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                >
                    Change defaults
                </button>
            </div>
            <dl className="mt-3 grid grid-cols-2 rounded-card border border-line bg-surface md:grid-cols-4">
                {runtimeDefaults.map((d, i) => (
                    <div
                        key={d.label}
                        className={cn(
                            'px-[19px] py-[19px]',
                            i > 0 && 'md:border-l md:border-line',
                            i % 2 === 1 && 'border-l border-line',
                        )}
                    >
                        <dt className="text-caption font-medium text-text-muted">
                            {d.label}
                        </dt>
                        <dd className="mt-1 text-[16px] font-semibold">
                            {d.value}
                        </dd>
                    </div>
                ))}
            </dl>
            <p className="mt-4 text-small text-text-muted">
                Venn uses these when a repo doesn&apos;t pin a version.
            </p>
        </VennAppLayout>
    );
}
