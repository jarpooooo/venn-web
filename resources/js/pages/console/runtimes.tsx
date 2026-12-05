import { Head, Link } from '@inertiajs/react';
import VennAppLayout from '@/layouts/venn/app-layout';
import type { ConsoleProject } from '@/types/console';

/** What Vercel uses when a repo does not pin anything. */
const DEFAULTS = [
    { label: 'Node.js', value: '22 LTS' },
    { label: 'Package manager', value: 'npm' },
    { label: 'Build output', value: 'From the framework' },
    { label: 'Static sites', value: 'No build' },
];

/**
 * W11e Runtimes. Projects are real; runtime detection is not built yet, so
 * every project shows the default and says so. TODO(real): read .nvmrc / engines.
 */
export default function Runtimes({ projects }: { projects: ConsoleProject[] }) {
    return (
        <VennAppLayout title="Runtimes">
            <Head title="Runtimes" />

            <p className="text-body text-text-body">
                Runtimes your deployed projects use on Vercel. Venn does not
                read them from your repo yet, so each project shows the default.
            </p>

            <h2 className="mt-8 text-[15px] font-semibold">In use</h2>
            {projects.length === 0 ? (
                <div className="mt-3 rounded-card border border-dashed border-line-strong p-8 text-center">
                    <p className="text-body font-semibold">
                        No deployed projects yet.
                    </p>
                    <Link
                        href="/projects/new?source=github"
                        className="mt-2 inline-block text-small font-semibold text-success hover:underline"
                    >
                        Import from GitHub
                    </Link>
                </div>
            ) : (
                <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
                    <table className="w-full min-w-[640px] text-left">
                        <thead className="bg-surface-subtle text-caption text-text-muted">
                            <tr>
                                <th className="px-[19px] py-3 font-medium">
                                    Project
                                </th>
                                <th className="py-3 font-medium">Runtime</th>
                                <th className="py-3 font-medium">Source</th>
                                <th className="py-3 font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {projects.map((p) => (
                                <tr
                                    key={p.id}
                                    className="h-14 border-t border-line"
                                >
                                    <td className="px-[19px] text-body font-semibold">
                                        <Link
                                            href={`/projects/${p.id}/runtimes`}
                                            className="hover:underline"
                                        >
                                            {p.name}
                                        </Link>
                                    </td>
                                    <td className="font-mono text-small text-text-body">
                                        Node.js 22
                                    </td>
                                    <td className="text-small text-text-body">
                                        {p.repo}
                                    </td>
                                    <td>
                                        <span className="rounded-control bg-surface-muted px-2 py-[3px] text-caption font-semibold text-text-body">
                                            Default, not detected
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <h2 className="mt-8 text-[15px] font-semibold">
                Defaults for new projects
            </h2>
            <dl className="mt-3 grid grid-cols-2 rounded-card border border-line bg-surface md:grid-cols-4">
                {DEFAULTS.map((d, i) => (
                    <div
                        key={d.label}
                        className={
                            i > 0
                                ? 'border-l border-line px-[19px] py-[19px]'
                                : 'px-[19px] py-[19px]'
                        }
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
                Vercel uses these when a repo doesn&apos;t pin a version.
            </p>
        </VennAppLayout>
    );
}
