import { Head, Link } from '@inertiajs/react';
import {
    Avatar,
    EmptyRow,
    FilterChips,
    PageHeader,
    Pagination,
    SearchBox,
    StatusText,
    Tag,
    dateFmt,
} from '@/components/admin/ui';
import AdminLayout from '@/layouts/admin/admin-layout';
import { ago } from '@/types/console';
import type { AdminUser, Paged } from '@/types/admin';

type Props = {
    users: Paged<AdminUser>;
    totals: { all: number; verified: number };
    filters: { q: string; filter: string; sort: string };
};

const PATH = '/admin/users';

export default function Users({ users, totals, filters }: Props) {
    const params = {
        q: filters.q || '',
        filter: filters.filter,
        sort: filters.sort,
    };
    const clean = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v),
    );

    return (
        <AdminLayout title="Users">
            <Head title="Users" />
            <PageHeader
                title="Users"
                description={`${totals.all} accounts, ${totals.verified} with a verified email.`}
            />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <SearchBox
                    value={filters.q}
                    placeholder="Search by name or email"
                    path={PATH}
                    params={clean}
                />
                <FilterChips
                    label="Filter users"
                    name="filter"
                    active={filters.filter}
                    path={PATH}
                    params={clean}
                    options={[
                        ['all', 'All'],
                        ['verified', 'Verified'],
                        ['unverified', 'Unverified'],
                        ['github', 'GitHub'],
                        ['email', 'Email'],
                    ]}
                />
                <FilterChips
                    label="Sort users"
                    name="sort"
                    active={filters.sort}
                    path={PATH}
                    params={clean}
                    options={[
                        ['newest', 'Newest first'],
                        ['oldest', 'Oldest first'],
                    ]}
                />
            </div>

            {users.data.length === 0 ? (
                <div className="mt-5">
                    <EmptyRow>No users match your search.</EmptyRow>
                </div>
            ) : (
                <>
                    {/* Phones: a card per user. */}
                    <ul className="mt-5 flex flex-col gap-3 md:hidden">
                        {users.data.map((u) => (
                            <li key={u.id}>
                                <Link
                                    href={`/admin/users/${u.id}`}
                                    className="surface-card venn-press block p-4"
                                >
                                    <span className="flex items-center gap-3">
                                        <Avatar
                                            initials={u.initials}
                                            size={32}
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-body font-semibold">
                                                {u.name}
                                            </span>
                                            <span className="block truncate text-small text-text-muted">
                                                {u.email}
                                            </span>
                                        </span>
                                    </span>
                                    <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-small text-text-body">
                                        <Tag>{u.sign_in}</Tag>
                                        <StatusText
                                            tone={u.verified ? 'ok' : 'warn'}
                                        >
                                            {u.verified
                                                ? 'Verified'
                                                : 'Unverified'}
                                        </StatusText>
                                        <span>{u.projects_count} projects</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <div className="surface-card mt-5 hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[820px] text-left">
                            <thead className="bg-surface-subtle text-caption text-text-muted">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        User
                                    </th>
                                    <th className="py-3 font-medium">
                                        Sign in
                                    </th>
                                    <th className="py-3 font-medium">Email</th>
                                    <th className="py-3 font-medium">
                                        Projects
                                    </th>
                                    <th className="py-3 font-medium">Joined</th>
                                    <th className="py-3 pr-5 font-medium">
                                        Last active
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.data.map((u) => (
                                    <tr
                                        key={u.id}
                                        className="h-16 border-t border-line hover:bg-surface-subtle"
                                    >
                                        <td className="px-5">
                                            <Link
                                                href={`/admin/users/${u.id}`}
                                                className="flex items-center gap-3 hover:underline"
                                            >
                                                <Avatar initials={u.initials} />
                                                <span className="min-w-0">
                                                    <span className="block truncate text-body font-semibold">
                                                        {u.name}
                                                    </span>
                                                    <span className="block truncate text-caption text-text-muted">
                                                        {u.email}
                                                    </span>
                                                </span>
                                            </Link>
                                        </td>
                                        <td>
                                            <Tag>{u.sign_in}</Tag>
                                        </td>
                                        <td>
                                            <StatusText
                                                tone={
                                                    u.verified ? 'ok' : 'warn'
                                                }
                                            >
                                                {u.verified
                                                    ? 'Verified'
                                                    : 'Unverified'}
                                            </StatusText>
                                        </td>
                                        <td className="text-small">
                                            {u.projects_count}
                                        </td>
                                        <td className="text-small whitespace-nowrap">
                                            {dateFmt(u.joined_at)}
                                        </td>
                                        <td className="pr-5 text-small whitespace-nowrap text-text-body">
                                            {u.last_active_at
                                                ? ago(u.last_active_at)
                                                : 'Never'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            <Pagination
                meta={users.meta}
                path={PATH}
                params={clean}
                noun="users"
            />
        </AdminLayout>
    );
}
