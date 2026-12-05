import { Head } from '@inertiajs/react';
import VennAppLayout from '@/layouts/venn/app-layout';
import type { ConsoleProject } from '@/types/console';

/**
 * W14c Project runtimes. Detection from the repo is not built yet, so this
 * shows what Vercel will use by default and says so. TODO(real): read .nvmrc / engines.
 */
export default function ProjectRuntimes({
    project,
}: {
    project: ConsoleProject;
}) {
    return (
        <VennAppLayout title="Runtimes" project={project}>
            <Head title={`${project.name} · Runtimes`} />

            {project.source === 'url' ? (
                <p className="text-body text-text-body">
                    {project.name} is a URL monitor. Venn does not run it, so
                    there is no runtime to show.
                </p>
            ) : (
                <>
                    <p className="text-body text-text-body">
                        Venn does not read the runtime from {project.repo} yet.
                        Until it does, Vercel builds it with its defaults below.
                    </p>
                    <div className="mt-6 overflow-x-auto rounded-card border border-line bg-surface">
                        <table className="w-full min-w-[560px] text-left">
                            <thead className="bg-surface-subtle text-caption text-text-muted">
                                <tr>
                                    <th className="px-[19px] py-3 font-medium">
                                        Environment
                                    </th>
                                    <th className="py-3 font-medium">
                                        Runtime
                                    </th>
                                    <th className="py-3 font-medium">
                                        Pinned by
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {['Production', 'Staging'].map((env) => (
                                    <tr
                                        key={env}
                                        className="h-14 border-t border-line"
                                    >
                                        <td className="px-[19px] text-body font-semibold">
                                            {env}
                                        </td>
                                        <td className="font-mono text-small text-text-body">
                                            Node.js 22
                                        </td>
                                        <td className="text-small text-text-muted">
                                            Vercel default
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-4 text-small text-text-muted">
                        To pin a version, add an .nvmrc file or an engines field
                        in package.json and deploy again.
                    </p>
                </>
            )}
        </VennAppLayout>
    );
}
