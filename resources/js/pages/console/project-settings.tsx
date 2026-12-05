import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/venn/confirm-delete-dialog';
import {
    SettingsRow as Row,
    SettingsSection as Section,
} from '@/components/venn/settings-section';
import { Switch } from '@/components/venn/switch';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api, isApiError } from '@/lib/api';
import { useUsage } from '@/lib/use-usage';
import { cn } from '@/lib/utils';
import { projectAddress, type ConsoleProject } from '@/types/console';

const INTERVALS = [1, 5, 10, 30] as const;

/** W24 Project settings + W24b Delete project. Real: PATCH / DELETE /api/v1/projects/{id}. */
export default function ProjectSettings({
    project,
}: {
    project: ConsoleProject;
}) {
    const { fast_checks: fast } = useUsage();
    const [name, setName] = useState(project.name);
    const [nameError, setNameError] = useState<string>();
    const [saving, setSaving] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteError, setDeleteError] = useState<string>();
    const m = project.monitoring;
    // 1 min is taken when another project uses it.
    const fastTaken = fast.used >= fast.limit && m.interval_minutes !== 1;

    /** Send one change; reload the page props on success. */
    const patch = (body: Record<string, unknown>, done: string) =>
        api('PATCH', `projects/${project.id}`, body)
            .then(() => {
                toast.success(done);
                router.reload();
            })
            .catch((e: unknown) => {
                if (isApiError(e) && e.errors.name) {
                    setNameError(e.errors.name[0]);

                    return;
                }

                toast.error(
                    isApiError(e) ? e.message : 'Could not save. Try again.',
                );
            });

    const saveName = () => {
        setSaving(true);
        void patch({ name: name.trim() }, 'Project name saved').finally(() =>
            setSaving(false),
        );
    };

    const remove = () =>
        api('DELETE', `projects/${project.id}`, { confirm: project.name })
            .then(() => {
                toast.success(`${project.name} deleted`);
                router.visit('/projects');
            })
            .catch((e: unknown) =>
                setDeleteError(
                    isApiError(e)
                        ? (e.errors.confirm?.[0] ?? e.message)
                        : 'Could not delete. Try again.',
                ),
            );

    return (
        <VennAppLayout title="Project settings" project={project}>
            <Head title={`${project.name} · Settings`} />

            <div className="flex max-w-[1144px] flex-col gap-8">
                <Section
                    title="General"
                    body={`Name, address and source of ${project.name}.`}
                >
                    <Row label="Project name">
                        <div>
                            <input
                                aria-label="Project name"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setNameError(undefined);
                                }}
                                aria-invalid={!!nameError}
                                className={cn(
                                    'h-10 w-full rounded-field border bg-surface px-3 text-body focus:ring-2 focus:ring-ring focus:outline-none sm:w-64',
                                    nameError
                                        ? 'border-danger'
                                        : 'border-line-strong',
                                )}
                            />
                            {nameError && (
                                <p className="mt-1 text-caption text-danger">
                                    {nameError}
                                </p>
                            )}
                        </div>
                    </Row>
                    <Row
                        label="Address"
                        hint={
                            project.source === 'url'
                                ? 'The URL Venn checks.'
                                : 'Set by Vercel. You cannot change it yet.'
                        }
                    >
                        <span className="text-body">
                            {projectAddress(project) || 'Not deployed yet'}
                        </span>
                    </Row>
                    <Row
                        label="Source"
                        hint={
                            project.source === 'github'
                                ? 'Public GitHub repository'
                                : 'Monitored URL'
                        }
                    >
                        <span className="text-body">
                            {project.source === 'github'
                                ? `${project.repo} · ${project.branch}`
                                : 'URL monitor'}
                        </span>
                    </Row>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-[15px] py-2.5">
                        <span className="text-small text-text-muted">
                            Changes to the name apply right away.
                        </span>
                        <button
                            type="button"
                            disabled={
                                saving ||
                                !name.trim() ||
                                name.trim() === project.name
                            }
                            onClick={saveName}
                            className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
                        >
                            {saving ? 'Saving…' : 'Save changes'}
                        </button>
                    </div>
                </Section>

                <Section
                    title="Monitoring"
                    body="How often Venn checks this project."
                >
                    <Row
                        label="Check every"
                        hint={`1-minute checks work for ${fast.limit} project at a time.`}
                    >
                        <div role="radiogroup" className="flex flex-wrap gap-2">
                            {INTERVALS.map((min) => (
                                <button
                                    key={min}
                                    type="button"
                                    role="radio"
                                    aria-checked={m.interval_minutes === min}
                                    disabled={min === 1 && fastTaken}
                                    title={
                                        min === 1 && fastTaken
                                            ? 'Another project already uses 1-minute checks'
                                            : undefined
                                    }
                                    onClick={() =>
                                        m.interval_minutes !== min &&
                                        void patch(
                                            { interval_minutes: min },
                                            `Checks every ${min} min`,
                                        )
                                    }
                                    className={cn(
                                        'inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-small font-semibold disabled:opacity-40',
                                        m.interval_minutes === min
                                            ? 'border-brand bg-brand text-brand-fg'
                                            : 'border-line-strong bg-surface hover:bg-surface-muted',
                                    )}
                                >
                                    {min} min
                                    {min === 1 && (
                                        <span
                                            className={cn(
                                                'text-caption font-normal',
                                                m.interval_minutes === min
                                                    ? 'text-brand-fg/80'
                                                    : 'text-text-muted',
                                            )}
                                        >
                                            Limited
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </Row>
                    <Row label="Alert after" hint="Failed checks in a row">
                        <select
                            aria-label="Alert after"
                            value={m.alert_failed_checks}
                            onChange={(e) =>
                                void patch(
                                    {
                                        alert_failed_checks: Number(
                                            e.target.value,
                                        ),
                                    },
                                    `Alert after ${e.target.value} failed checks`,
                                )
                            }
                            className="h-9 w-[114px] rounded-field border border-line-strong bg-surface px-2.5 text-small"
                        >
                            {[1, 2, 3, 5, 10].map((n) => (
                                <option key={n} value={n}>
                                    {n} {n === 1 ? 'check' : 'checks'}
                                </option>
                            ))}
                        </select>
                    </Row>
                    <Row
                        label="Pause monitoring"
                        hint="No checks and no alerts while paused."
                    >
                        <Switch
                            label="Pause monitoring"
                            checked={m.paused}
                            onChange={(v) =>
                                void patch(
                                    { paused: v },
                                    v
                                        ? 'Monitoring paused'
                                        : 'Monitoring resumed',
                                )
                            }
                        />
                    </Row>
                </Section>

                <Section title="Danger zone" body="Cannot be undone.">
                    <Row
                        label="Delete project"
                        hint={`Removes ${project.name}, its checks, incidents and deploys.`}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setDeleteError(undefined);
                                setDeleteOpen(true);
                            }}
                            className="inline-flex h-8 items-center rounded-control border border-danger bg-surface px-3 text-small font-semibold text-danger hover:bg-danger-surface"
                        >
                            Delete project
                        </button>
                    </Row>
                </Section>
            </div>

            <ConfirmDeleteDialog
                key={deleteOpen ? 'delete-open' : 'delete-closed'}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title={`Delete ${project.name}?`}
                body={`This removes the project, its checks, incidents and all deploys from Venn.`}
                confirmText={project.name}
                action="Delete project"
                onConfirm={remove}
                error={deleteError}
            />
        </VennAppLayout>
    );
}
