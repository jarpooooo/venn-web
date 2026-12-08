import { Head, Link, router } from '@inertiajs/react';
import {
    EmptyRow,
    ExternalAddress,
    FilterChips,
    PageHeader,
    Pagination,
    ReportStatusText,
    SearchBox,
    dateFmt,
} from '@/components/admin/ui';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminReport, Paged } from '@/types/admin';

type Props = {
    reports: Paged<AdminReport>;
    counts: Record<string, number>;
    reasons: Record<string, string>;
    filters: { q: string; status: string; reason: string };
};

const PATH = '/admin/reports';

export default function Reports({ reports, counts, reasons, filters }: Props) {
    const clean = Object.fromEntries(
        Object.entries({
            q: filters.q,
            status: filters.status,
            reason: filters.reason,
        }).filter(([, v]) => v),
    );

    return (
        <AdminLayout title="Reports">
            <Head title="Reports" />
            <PageHeader
                title="Reports"
                description="Sent from the public report page. Open one to review it."
            />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <SearchBox
                    value={filters.q}
                    placeholder="Search address, ID, or project"
                    path={PATH}
                    params={clean}
                />
                <FilterChips
                    label="Filter by status"
                    name="status"
                    active={filters.status}
                    path={PATH}
                    params={clean}
                    options={[
                        ['all', `All ${counts.all}`],
                        ['received', `Received ${counts.received}`],
                        ['in_review', `In review ${counts.in_review}`],
                        ['taken_down', `Taken down ${counts.taken_down}`],
                        ['dismissed', `Dismissed ${counts.dismissed}`],
                    ]}
                />
                <label className="block">
                    <span className="sr-only">Filter by reason</span>
                    <select
                        value={filters.reason}
                        onChange={(e) => {
                            router.get(
                                PATH,
                                {
                                    ...clean,
                                    reason: e.target.value,
                                    page: undefined,
                                },
                                { preserveScroll: true },
                            );
                        }}
                        className="h-8 rounded-full border border-line-strong bg-surface px-3 text-small font-semibold focus:ring-2 focus:ring-ring focus:outline-none"
                    >
                        <option value="any">Any reason</option>
                        {Object.entries(reasons).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {reports.data.length === 0 ? (
                <div className="mt-5">
                    <EmptyRow>No reports match.</EmptyRow>
                </div>
            ) : (
                <>
                    <ul className="mt-5 flex flex-col gap-3 md:hidden">
                        {reports.data.map((r) => (
                            <li key={r.id}>
                                <Link
                                    href={`/admin/reports/${r.id}`}
                                    className="surface-card venn-press block p-4"
                                >
                                    <span className="flex items-start justify-between gap-3">
                                        <span className="min-w-0">
                                            <span className="block font-mono text-small font-semibold">
                                                {r.id}
                                            </span>
                                            <span className="block truncate text-small text-text-muted">
                                                {r.url.replace(
                                                    /^https?:\/\//,
                                                    '',
                                                )}
                                            </span>
                                        </span>
                                        <ReportStatusText status={r.status} />
                                    </span>
                                    <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-small text-text-body">
                                        <span>{r.reason_label}</span>
                                        <span className="text-text-muted">
                                            {dateFmt(r.created_at)}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <div className="surface-card mt-5 hidden overflow-x-auto md:block">
                        <table className="w-full min-w-[960px] text-left">
                            <thead className="bg-surface-subtle text-caption text-text-muted">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        Report
                                    </th>
                                    <th className="py-3 font-medium">
                                        Reported address
                                    </th>
                                    <th className="py-3 font-medium">Reason</th>
                                    <th className="py-3 font-medium">
                                        Project
                                    </th>
                                    <th className="py-3 font-medium">
                                        Reporter
                                    </th>
                                    <th className="py-3 font-medium">
                                        Received
                                    </th>
                                    <th className="py-3 pr-5 font-medium">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {reports.data.map((r) => (
                                    <tr
                                        key={r.id}
                                        className="h-16 border-t border-line hover:bg-surface-subtle"
                                    >
                                        <td className="px-5">
                                            <Link
                                                href={`/admin/reports/${r.id}`}
                                                className="font-mono text-small font-semibold hover:underline"
                                            >
                                                {r.id}
                                            </Link>
                                        </td>
                                        <td className="max-w-[240px] text-small">
                                            <ExternalAddress href={r.url} />
                                        </td>
                                        <td className="text-small">
                                            {r.reason_label}
                                        </td>
                                        <td className="text-small">
                                            {r.project ? (
                                                r.project.name
                                            ) : (
                                                <span className="text-text-muted">
                                                    Not matched
                                                </span>
                                            )}
                                        </td>
                                        <td className="max-w-[180px] truncate text-small text-text-body">
                                            {r.reporter ?? (
                                                <span className="text-text-muted">
                                                    Anonymous
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-small whitespace-nowrap">
                                            {dateFmt(r.created_at)}
                                        </td>
                                        <td className="pr-5">
                                            <ReportStatusText
                                                status={r.status}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            <Pagination
                meta={reports.meta}
                path={PATH}
                params={clean}
                noun="reports"
            />
        </AdminLayout>
    );
}
