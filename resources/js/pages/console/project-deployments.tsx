import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Banner, bannerSecondary } from '@/components/venn/banner';
import { DeploymentsTable } from '@/components/venn/deployments-table';
import { Icon } from '@/components/venn/icon';
import { VerifyBanner } from '@/components/venn/verify-banner';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api, isApiError } from '@/lib/api';
import { useCurrentUser } from '@/lib/current-user';
import { useUsage } from '@/lib/use-usage';
import type { ConsoleDeployment, ConsoleProject } from '@/types/console';

/**
 * W13 Deployments + W13b daily limit + W13c in queue + W13d verify email.
 * Deploy creates a real "queued" record; nothing is sent to Vercel yet.
 */
export default function ProjectDeployments({
    project,
    deployments,
}: {
    project: ConsoleProject;
    deployments: ConsoleDeployment[];
}) {
    const { user } = useCurrentUser();
    const { deploys } = useUsage();
    const [busy, setBusy] = useState(false);
    const verified = !!user?.email_verified_at;
    const deploysFull = deploys.used >= deploys.limit;
    const queued = deployments.find((d) => d.status === 'queued');
    const deployable = project.source === 'github';

    const deploy = () => {
        setBusy(true);
        api('POST', `projects/${project.id}/deployments`, {
            environment: project.environment ?? 'production',
            branch: project.branch ?? 'main',
        })
            .then(() => {
                toast.success('Deploy queued');
                router.reload();
            })
            .catch((e: unknown) =>
                toast.error(
                    isApiError(e) ? e.message : 'Could not start the deploy.',
                ),
            )
            .finally(() => setBusy(false));
    };

    const cancel = (d: ConsoleDeployment) =>
        api('POST', `deployments/${d.id}/cancel`)
            .then(() => {
                toast.success('Deploy cancelled');
                router.reload();
            })
            .catch((e: unknown) =>
                toast.error(isApiError(e) ? e.message : 'Could not cancel.'),
            );

    return (
        <VennAppLayout title="Deployments" project={project}>
            <Head title={`${project.name} · Deployments`} />

            <VerifyBanner />
            {verified && deploysFull && deployable && (
                <Banner icon="warn" title="Daily deploy limit reached">
                    You&apos;ve used {deploys.used} of {deploys.limit} deploys
                    today. The limit resets at 00:00 UTC. Monitoring keeps
                    running.
                </Banner>
            )}
            {queued && (
                <Banner
                    icon="clock"
                    title={`${queued.commit_sha ?? queued.branch} is waiting in the queue`}
                    actions={
                        <button
                            type="button"
                            onClick={() => void cancel(queued)}
                            className={bannerSecondary}
                        >
                            Cancel deploy
                        </button>
                    }
                >
                    {queued.queue_ahead
                        ? `${queued.queue_ahead} ${queued.queue_ahead === 1 ? 'deploy is' : 'deploys are'} ahead of it.`
                        : 'It is next in line.'}{' '}
                    Deploys to Vercel are not switched on yet, so it stays
                    queued for now.
                </Banner>
            )}
            {!deployable && (
                <Banner
                    icon="activity"
                    title="This project only monitors a URL"
                >
                    There is nothing to deploy. Its checks and alerts are on the
                    overview.
                </Banner>
            )}

            <DeploymentsTable
                items={deployments}
                showProject={false}
                actions={
                    deployable && (
                        <button
                            type="button"
                            onClick={deploy}
                            disabled={
                                busy || !verified || deploysFull || !!queued
                            }
                            title={
                                !verified
                                    ? 'Verify your email to deploy'
                                    : deploysFull
                                      ? 'Daily deploy limit reached'
                                      : queued
                                        ? 'A deploy is already waiting'
                                        : undefined
                            }
                            className="inline-flex h-10 items-center gap-2.5 rounded-control bg-brand px-4 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
                        >
                            <Icon name="deploy" size={14} />
                            {busy ? 'Queuing…' : 'Deploy'}
                        </button>
                    )
                }
            />
        </VennAppLayout>
    );
}
