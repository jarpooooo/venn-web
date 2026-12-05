import { Head, Link } from '@inertiajs/react';
import { DeploymentsTable } from '@/components/venn/deployments-table';
import { Icon } from '@/components/venn/icon';
import VennAppLayout from '@/layouts/venn/app-layout';
import type { ConsoleDeployment } from '@/types/console';

/** W11d Deployments, all projects. Real data. */
export default function Deployments({
    deployments,
}: {
    deployments: ConsoleDeployment[];
}) {
    return (
        <VennAppLayout title="Deployments">
            <Head title="Deployments" />
            <DeploymentsTable
                items={deployments}
                showProject
                actions={
                    <Link
                        href="/projects/new?source=github"
                        className="inline-flex h-10 items-center gap-2 rounded-control bg-brand px-3.5 text-small font-semibold text-brand-fg hover:opacity-90"
                    >
                        <Icon name="github" size={18} />
                        Import from GitHub
                    </Link>
                }
            />
        </VennAppLayout>
    );
}
