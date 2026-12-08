import { Head, Link } from '@inertiajs/react';
import {
    Avatar,
    EmptyRow,
    ExternalAddress,
    FilterChips,
    PageHeader,
    Pagination,
    ProjectStatus,
    SearchBox,
    Tag,
    dateFmt,
} from '@/components/admin/ui';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminOwner, AdminProject, Paged } from '@/types/admin';

type Row = AdminProject & { owner: AdminOwner | null };

type Props = {
    projects: Paged<Row>;
    totals: { all: number; github: number; url: number };
    filters: { q: string; source: string; status: string };
};

const PATH = '/admin/imports';

export default function Imports({ projects, totals, filters }: Props) {
    const clean = Object.fromEntries(
        Object.entries({
            q: filters.q,
            source: filters.source,
            status: filters.status,
        }).filter(([, v]) => v),
    );

    return (
        <AdminLayout title="Imports">
            <Head title="Imports" />
            <PageHeader
                title="Imports"
                description={`${totals.all} projects added by users (${totals.github} from GitHub, ${totals.url} by URL). Links open the live site in a new tab.`}
            />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <SearchBox
                    value={filters.q}
                    placeholder="Search by project, owner, or address"
                    path={PATH}
                    params={clean}
                />
                <FilterChips
                    label="Filter by source"
                    name="source"
                    active={filters.source}
                    path={PATH}
                    params={clean}
                    options={[
                        ['all', `All ${totals.all}`],
                        ['github', 'GitHub'],
                        ['url', 'URL'],
                    ]}
                />
                <FilterChips
                    label="Filter by status"
                    name="status"
                    active={filters.status}
                    path={PATH}
                    params={clean}
                    options={[
                        ['any', 'Any status'],
                        ['healthy', 'Healthy'],
                        ['down', 'Down'],
                        ['suspended', 'Suspended'],
                    ]}
                />
            </div>

            {projects.data.length === 0 ? (
                <div className="mt-5">
                    <EmptyRow>No projects match.</EmptyRow>
                </div>
            ) : (
                <>
                    <ul className="mt-5 flex flex-col gap-3 md:hidden">
                        {projects.data.map((p) => (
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
                                    {p.owner && (
                                        <Link
                                            href={`/admin/users/${p.owner.id}`}
                                            className="font-semibold hover:underline"
                                        >
                                            {p.owner.name}
                                        </Link>
                                    )}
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

                    <div className="surface-card mt-5 hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[980px] text-left">
                            <thead className="bg-surface-subtle text-caption text-text-muted">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        Project
                                    </th>
                                    <th className="py-3 font-medium">Owner</th>
                                    <th className="py-3 font-medium">Source</th>
                                    <th className="py-3 font-medium">
                                        Address
                                    </th>
                                    <th className="py-3 font-medium">
                                        Live site
                                    </th>
                                    <th className="py-3 font-medium">Status</th>
                                    <th className="py-3 pr-5 font-medium">
                                        Added
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {projects.data.map((p) => (
                                    <tr
                                        key={p.id}
                                        className="h-16 border-t border-line hover:bg-surface-subtle"
                                    >
                                        <td className="max-w-[200px] px-5 text-body font-semibold">
                                            <span className="block truncate">
                                                {p.name}
                                            </span>
                                        </td>
                                        <td>
                                            {p.owner && (
                                                <Link
                                                    href={`/admin/users/${p.owner.id}`}
                                                    className="flex items-center gap-2 hover:underline"
                                                >
                                                    <Avatar
                                                        initials={
                                                            p.owner.initials
                                                        }
                                                        size={24}
                                                    />
                                                    <span className="text-small font-semibold whitespace-nowrap">
                                                        {p.owner.name}
                                                    </span>
                                                </Link>
                                            )}
                                        </td>
                                        <td>
                                            <Tag>
                                                {p.source === 'github'
                                                    ? 'GitHub'
                                                    : 'URL'}
                                            </Tag>
                                        </td>
                                        <td className="max-w-[200px] text-small text-text-body">
                                            <span className="block truncate">
                                                {p.address}
                                            </span>
                                        </td>
                                        <td className="max-w-[220px] text-small">
                                            <ExternalAddress
                                                href={p.live_url}
                                            />
                                        </td>
                                        <td>
                                            <ProjectStatus state={p.state} />
                                        </td>
                                        <td className="pr-5 text-small whitespace-nowrap">
                                            {dateFmt(p.created_at)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            <Pagination
                meta={projects.meta}
                path={PATH}
                params={clean}
                noun="projects"
            />
        </AdminLayout>
    );
}
