import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { Icon } from '@/components/venn/icon';
import { Switch } from '@/components/venn/switch';
import { projectSource } from '@/data/project-pages';
import { projects } from '@/data/projects';
import { usage } from '@/data/workspace';
import VennAppLayout from '@/layouts/venn/app-layout';
import { cn } from '@/lib/utils';
import { ProjectNotFound } from './project-runtimes';

const INTERVALS = [1, 5, 10, 30] as const;
const btnSecondary =
    'inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted';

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

            <DeleteDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                name={project.name}
                domain={project.domain}
            />
        </VennAppLayout>
    );
}

function DeleteDialog({
    open,
    onOpenChange,
    name,
    domain,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    name: string;
    domain: string;
}) {
    const [typed, setTyped] = useState('');
    const [busy, setBusy] = useState(false);
    const ok = typed === name;

    const remove = () => {
        if (!ok) {
            return;
        }

        setBusy(true);
        // TODO(real): DELETE /api/v1/projects/{id}
        window.setTimeout(() => {
            toast.success(`${name} deleted`);
            router.visit('/projects');
        }, 500);
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!busy) {
                    onOpenChange(v);
                    setTyped('');
                }
            }}
        >
            <DialogContent className="max-w-[440px] gap-0 p-[17px]">
                <DialogTitle className="text-h4 font-bold">
                    Delete {name}?
                </DialogTitle>
                <DialogDescription className="mt-3 text-small text-text-body">
                    This removes the project, its checks, incidents and all
                    deploys. The address {domain} goes offline.
                </DialogDescription>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        remove();
                    }}
                >
                    <label
                        htmlFor="confirm-name"
                        className="mt-4 block text-caption font-medium text-text-body"
                    >
                        Type {name} to confirm
                    </label>
                    <input
                        id="confirm-name"
                        autoFocus
                        autoComplete="off"
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        className="mt-2 h-10 w-full rounded-field border border-line-strong bg-surface px-3 text-body focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                        <span className="text-caption text-text-muted">
                            Esc cancels
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => onOpenChange(false)}
                                className={btnSecondary}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={!ok || busy}
                                className="inline-flex h-8 items-center gap-2 rounded-control bg-danger px-3 text-small font-semibold text-white hover:opacity-90 disabled:opacity-40"
                            >
                                {busy && (
                                    <Icon
                                        name="refresh"
                                        size={14}
                                        className="animate-spin"
                                    />
                                )}
                                Delete project
                            </button>
                        </div>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function Section({
    title,
    body,
    children,
}: {
    title: string;
    body: string;
    children: React.ReactNode;
}) {
    return (
        <section className="grid gap-4 md:grid-cols-[320px_1fr] md:gap-8">
            <div>
                <h2 className="text-body font-semibold">{title}</h2>
                <p className="mt-1 text-small text-text-muted">{body}</p>
            </div>
            <div className="divide-y divide-line rounded-card border border-line bg-surface">
                {children}
            </div>
        </section>
    );
}

function Row({
    label,
    hint,
    children,
}: {
    label: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 px-[15px] py-2.5">
            <div>
                <p className="text-body font-medium">{label}</p>
                {hint && <p className="text-caption text-text-muted">{hint}</p>}
            </div>
            {children}
        </div>
    );
}
