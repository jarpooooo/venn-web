import { Head, Link } from '@inertiajs/react';
import { projectRuntime as rt } from '@/data/project-pages';
import { projects } from '@/data/projects';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';

const chip = 'rounded-control px-2 py-[3px] text-caption font-semibold';

/** W14c Project runtimes. Node.js / static only. TODO(real): GET /api/v1/runtimes. */
export default function ProjectRuntimes({ slug }: { slug: string }) {
    const project = projects.find((p) => p.slug === slug);

    if (!project) {
        return <ProjectNotFound slug={slug} />;
    }

    return (
        <VennAppLayout title="Runtimes" project={project}>
            <Head title={`${project.name} · Runtimes`} />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-body text-text-body">
                    {project.name} {rt.summary}
                </p>
                <Link
                    href="/download"
                    className="inline-flex h-9 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                >
                    Open in desktop app
                </Link>
            </div>

            <h2 className="mt-7 text-[15px] font-semibold">Environments</h2>
            <div className="mt-3 overflow-x-auto rounded-card border border-line bg-surface">
                <table className="w-full min-w-[760px] text-left">
                    <thead className="bg-surface-subtle text-caption text-text-muted">
                        <tr>
                            <th className="px-[19px] py-3 font-medium">
                                Environment
                            </th>
                            <th className="py-3 font-medium">Runtime</th>
                            <th className="py-3 font-medium">Pinned by</th>
                            <th className="py-3 font-medium">Last checked</th>
                            <th className="py-3 font-medium">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rt.environments.map((e) => (
                            <tr
                                key={e.env}
                                className="h-14 border-t border-line"
                            >
                                <td className="px-[19px] text-body font-semibold">
                                    {e.env}
                                </td>
                                <td className="text-body text-text-body">
                                    {e.runtime}
                                </td>
                                <td
                                    className={cn(
                                        'text-small text-text-body',
                                        e.pinnedBy.startsWith('.') &&
                                            'font-mono',
                                    )}
                                >
                                    {e.pinnedBy}
                                </td>
                                <td className="text-body text-text-body">
                                    {e.checked}
                                </td>
                                <td>
                                    <span
                                        className={cn(
                                            chip,
                                            e.status === 'match'
                                                ? 'bg-tag-new-bg text-tag-new-fg'
                                                : 'bg-surface-muted text-text-body',
                                        )}
                                    >
                                        {e.status === 'match'
                                            ? 'Matches local'
                                            : 'Reported by desktop'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">
                <section className="rounded-card border border-line bg-surface p-[19px]">
                    <div className="flex items-start justify-between gap-3">
                        <h2 className="text-body font-semibold">
                            Update available
                        </h2>
                        <span
                            className={cn(
                                chip,
                                'bg-surface-muted text-text-body',
                            )}
                        >
                            Optional
                        </span>
                    </div>
                    <p className="mt-3 text-h4 font-bold">
                        {rt.update.version}
                    </p>
                    <p className="mt-3 text-small text-text-body">
                        {rt.update.body}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <a
                            href="https://nodejs.org/en/blog/release"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                        >
                            Release notes
                        </a>
                        <span className="text-small text-text-muted">
                            Production keeps Node.js 22 until you deploy the
                            change.
                        </span>
                    </div>
                </section>

                <section className="rounded-card border border-line bg-surface p-[19px]">
                    <div className="flex items-baseline justify-between gap-3">
                        <h2 className="text-body font-semibold">Packages</h2>
                        <span className="text-small text-text-muted">
                            {rt.packageFile} · {rt.packageCount} packages
                        </span>
                    </div>
                    <ul className="mt-3">
                        {rt.packages.map((p) => (
                            <li
                                key={p.name}
                                className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-line py-2.5 sm:grid-cols-[140px_1fr_auto]"
                            >
                                <span className="font-mono text-small font-medium">
                                    {p.name}
                                </span>
                                <span className="hidden font-mono text-small text-text-body sm:block">
                                    {p.from} → {p.to}
                                </span>
                                <span
                                    className={cn(
                                        chip,
                                        p.kind === 'Breaking changes'
                                            ? 'bg-warn-surface text-warn-fg'
                                            : 'bg-surface-muted text-text-body',
                                    )}
                                >
                                    {p.kind}
                                </span>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-2 text-caption text-text-muted">
                        Venn never updates packages on its own.
                    </p>
                </section>
            </div>
        </VennAppLayout>
    );
}

export function ProjectNotFound({ slug }: { slug: string }) {
    return (
        <VennAppLayout title="Project not found">
            <Head title="Project not found" />
            <p className="py-20 text-center text-body text-text-muted">
                No project called “{slug}”.{' '}
                <Link href="/projects" className="font-semibold text-success">
                    Back to projects
                </Link>
            </p>
        </VennAppLayout>
    );
}
