import { Head, Link } from '@inertiajs/react';
import { toast } from 'sonner';
import {
    Avatar,
    Card,
    ExternalAddress,
    Fact,
    ProjectStatus,
    StatusText,
    Tag,
    buttonClass,
    dateFmt,
} from '@/components/admin/ui';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminProject, AdminUser } from '@/types/admin';
import { ago } from '@/types/console';

type Props = {
    user: AdminUser & {
        github_username: string | null;
        workspace: 'personal' | 'team';
    };
    projects: AdminProject[];
};

export default function User({ user, projects }: Props) {
    const copyEmail = () =>
        navigator.clipboard
            ?.writeText(user.email)
            .then(() => toast.success('Email copied'))
            .catch(() => toast.error('Could not copy.'));

    return (
        <AdminLayout
            title={user.name}
            breadcrumb={
                <>
                    <Link
                        href="/admin/users"
                        className="text-text-muted hover:underline"
                    >
                        Users
                    </Link>{' '}
                    / {user.name}
                </>
            }
        >
            <Head title={user.name} />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                    <Avatar initials={user.initials} size={48} />
                    <div className="min-w-0">
                        <h1 className="truncate text-[26px] leading-8 font-bold tracking-[-0.02em] md:text-[30px] md:leading-9">
                            {user.name}
                        </h1>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-text-muted">
                            <span className="break-all">{user.email}</span>
                            <StatusText tone={user.verified ? 'ok' : 'warn'}>
                                {user.verified ? 'Verified' : 'Unverified'}
                            </StatusText>
                            <Tag>{user.sign_in}</Tag>
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={copyEmail}
                        className={buttonClass}
                    >
                        Copy email
                    </button>
                    {user.github_username && (
                        <a
                            href={`https://github.com/${user.github_username}`}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className={buttonClass}
                        >
                            GitHub profile
                            <span className="sr-only">
                                (opens in a new tab)
                            </span>
                        </a>
                    )}
                </div>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
                <Card title="Account">
                    <dl>
                        <Fact label="User ID">
                            <span className="font-mono">{user.id}</span>
                        </Fact>
                        <Fact label="Joined">{dateFmt(user.joined_at)}</Fact>
                        <Fact label="Last active">
                            {user.last_active_at
                                ? ago(user.last_active_at)
                                : 'Never'}
                        </Fact>
                        <Fact label="Sign in">{user.sign_in}</Fact>
                        <Fact label="Workspace">
                            <span className="capitalize">{user.workspace}</span>
                        </Fact>
                        <Fact label="Projects">{user.projects_count}</Fact>
                    </dl>
                </Card>

                <section className="min-w-0">
                    <h2 className="text-[16px] font-semibold">
                        Imported projects
                    </h2>
                    <p className="mt-0.5 mb-3 text-small text-text-muted">
                        {projects.length} projects. Links open the live site in
                        a new tab.
                    </p>

                    {projects.length === 0 ? (
                        <div className="surface-card p-8 text-center text-small text-text-muted">
                            This user has not imported anything.
                        </div>
                    ) : (
                        <>
                            <ul className="flex flex-col gap-3 md:hidden">
                                {projects.map((p) => (
                                    <li key={p.id} className="surface-card p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <span className="min-w-0">
                                                <span className="block truncate text-body font-semibold">
                                                    {p.name}
                                                </span>
                                                <span className="block truncate text-small text-text-muted">
                                                    {p.address}
                                                </span>
                                            </span>
                                            <ProjectStatus state={p.state} />
                                        </div>
                                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-small">
                                            <Tag>
                                                {p.source === 'github'
                                                    ? 'GitHub'
                                                    : 'URL'}
                                            </Tag>
                                            <span className="text-text-muted">
                                                {dateFmt(p.created_at)}
                                            </span>
                                        </div>
                                        <div className="mt-3 text-small">
                                            <ExternalAddress
                                                href={p.live_url}
                                                label="Live site"
                                            />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                            <div className="surface-card hidden overflow-x-auto md:block">
                                <table className="w-full min-w-[640px] text-left">
                                    <thead className="bg-surface-subtle text-caption text-text-muted">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">
                                                Project
                                            </th>
                                            <th className="py-3 font-medium">
                                                Source
                                            </th>
                                            <th className="py-3 font-medium">
                                                Status
                                            </th>
                                            <th className="py-3 font-medium">
                                                Added
                                            </th>
                                            <th className="py-3 pr-5 font-medium">
                                                Open
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {projects.map((p) => (
                                            <tr
                                                key={p.id}
                                                className="h-14 border-t border-line"
                                            >
                                                <td className="max-w-[260px] px-5">
                                                    <span className="block truncate text-body font-semibold">
                                                        {p.name}
                                                    </span>
                                                    <span className="block truncate text-caption text-text-muted">
                                                        {p.address}
                                                    </span>
                                                </td>
                                                <td>
                                                    <Tag>
                                                        {p.source === 'github'
                                                            ? 'GitHub'
                                                            : 'URL'}
                                                    </Tag>
                                                </td>
                                                <td>
                                                    <ProjectStatus
                                                        state={p.state}
                                                    />
                                                </td>
                                                <td className="text-small whitespace-nowrap">
                                                    {dateFmt(p.created_at)}
                                                </td>
                                                <td className="max-w-[200px] pr-5 text-small">
                                                    <ExternalAddress
                                                        href={p.live_url}
                                                        label="Live site"
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>
            </div>
        </AdminLayout>
    );
}
