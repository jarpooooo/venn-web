import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/venn/confirm-delete-dialog';
import {
    SettingsRow as Row,
    SettingsSection as Section,
} from '@/components/venn/settings-section';
import { Switch } from '@/components/venn/switch';
import { projectSource } from '@/data/project-pages';
import { projects } from '@/data/projects';
import { usage } from '@/data/workspace';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';
import { ProjectNotFound } from './project-runtimes';

const INTERVALS = [1, 5, 10, 30] as const;

/**
 * W24 Project settings + W24b Delete project dialog.
 * Mock. TODO(real): PATCH / DELETE /api/v1/projects/{id}.
 */
export default function ProjectSettings({ slug }: { slug: string }) {
    const project = projects.find((p) => p.slug === slug);
    const [name, setName] = useState(project?.name ?? '');
    const [interval, setInterval] = useState<(typeof INTERVALS)[number]>(5);
    const [alertAfter, setAlertAfter] = useState(3);
    const [paused, setPaused] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    if (!project) {
        return <ProjectNotFound slug={slug} />;
    }

    const src = projectSource[project.slug];
    const nameError = !/^[a-z0-9][a-z0-9-]*$/.test(name)
        ? 'Use lowercase letters, numbers and dashes.'
        : undefined;

    return (
        <VennAppLayout title="Project settings" project={project}>
            <Head title={`${project.name} · Settings`} />

            <div className="flex max-w-[1144px] flex-col gap-8">
                <Section
                    title="General"
                    body={`Name, address and source of ${project.name}.`}
                >
                    <Row label="Project name">
                        <input
                            aria-label="Project name"
                            value={name}
                            onChange={(e) =>
                                setName(e.target.value.toLowerCase())
                            }
                            aria-invalid={!!nameError}
                            className={cn(
                                'h-10 w-full rounded-field border bg-surface px-3 text-body focus:ring-2 focus:ring-ring focus:outline-none sm:w-64',
                                nameError
                                    ? 'border-danger'
                                    : 'border-line-strong',
                            )}
                        />
                    </Row>
                    <Row
                        label="Address"
                        hint="Set by Vercel. You cannot change it yet."
                    >
                        <span className="text-body">{project.domain}</span>
                    </Row>
                    <Row
                        label="Source"
                        hint={
                            src?.repo
                                ? 'Public GitHub repository'
                                : 'Monitored URL'
                        }
                    >
                        <span className="text-body">
                            {src?.repo
                                ? `${src.repo} · ${src.branch}`
                                : project.domain}
                        </span>
                    </Row>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-[15px] py-2.5">
                        <span className="text-small text-text-muted">
                            {nameError ??
                                'Changes to the name apply right away.'}
                        </span>
                        <button
                            type="button"
                            disabled={!!nameError || name === project.name}
                            onClick={() => toast.success('Project name saved')}
                            className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
                        >
                            Save changes
                        </button>
                    </div>
                </Section>

                <Section
                    title="Monitoring"
                    body="How often Venn checks this project."
                >
                    <Row
                        label="Check every"
                        hint={`1-minute checks work for ${usage.oneMinute.limit} project at a time.`}
                    >
                        <div role="radiogroup" className="flex flex-wrap gap-2">
                            {INTERVALS.map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    role="radio"
                                    aria-checked={interval === m}
                                    onClick={() => {
                                        setInterval(m);
                                        toast.success(`Checks every ${m} min`);
                                    }}
                                    className={cn(
                                        'inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-small font-semibold',
                                        interval === m
                                            ? 'border-brand bg-brand text-brand-fg'
                                            : 'border-line-strong bg-surface hover:bg-surface-muted',
                                    )}
                                >
                                    {m} min
                                    {m === 1 && (
                                        <span
                                            className={cn(
                                                'text-caption font-normal',
                                                interval === m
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
                            value={alertAfter}
                            onChange={(e) =>
                                setAlertAfter(Number(e.target.value))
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
                            checked={paused}
                            onChange={(v) => {
                                setPaused(v);
                                toast(
                                    v
                                        ? 'Monitoring paused'
                                        : 'Monitoring resumed',
                                );
                            }}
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
                            onClick={() => setConfirmOpen(true)}
                            className="inline-flex h-8 items-center rounded-control border border-danger bg-surface px-3 text-small font-semibold text-danger hover:bg-danger-surface"
                        >
                            Delete project
                        </button>
                    </Row>
                </Section>
            </div>

            <ConfirmDeleteDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title={`Delete ${project.name}?`}
                body={`This removes the project, its checks, incidents and all deploys. The address ${project.domain} goes offline.`}
                confirmText={project.name}
                action="Delete project"
                onConfirm={() =>
                    // TODO(real): DELETE /api/v1/projects/{id}
                    new Promise<void>((done) =>
                        window.setTimeout(() => {
                            toast.success(`${project.name} deleted`);
                            router.visit('/projects');
                            done();
                        }, 500),
                    )
                }
            />
        </VennAppLayout>
    );
}
