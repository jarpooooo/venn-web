import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '@/components/venn/icon';
import {
    SettingsRow as Row,
    SettingsSection as Section,
} from '@/components/venn/settings-section';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api, isApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

type Workspace = {
    id: string;
    type: 'personal' | 'team';
    name: string;
    slug: string;
    projects_count: number;
};

const btnSecondary =
    'inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted disabled:opacity-40';

/** W18 Workspace settings. Real: PATCH /api/v1/workspaces/{id}. */
export default function SettingsWorkspace({
    workspace,
    github,
}: {
    workspace: Workspace | null;
    github: { connected: boolean; username: string | null };
}) {
    const [name, setName] = useState(workspace?.name ?? '');
    const [slug, setSlug] = useState(workspace?.slug ?? '');
    const [errors, setErrors] = useState<{ name?: string; slug?: string }>({});
    const [saving, setSaving] = useState(false);

    if (!workspace) {
        return (
            <VennAppLayout title="Settings">
                <Head title="Settings" />
                <p className="py-20 text-center text-body text-text-muted">
                    You don&apos;t have a workspace yet.
                </p>
            </VennAppLayout>
        );
    }

    const dirty = name !== workspace.name || slug !== workspace.slug;

    const save = () => {
        setSaving(true);
        api('PATCH', `workspaces/${workspace.id}`, { name, slug })
            .then(() => {
                toast.success('Workspace saved');
                router.reload({ only: ['workspace'] });
            })
            .catch((e: unknown) => {
                if (isApiError(e) && e.status === 422) {
                    setErrors({
                        name: e.errors.name?.[0],
                        slug: e.errors.slug?.[0],
                    });
                } else {
                    toast.error('Could not save. Try again.');
                }
            })
            .finally(() => setSaving(false));
    };

    const remove = () => {
        const typed = window.prompt(
            `This removes ${workspace.projects_count} projects and their deploys. Type "${workspace.name}" to confirm.`,
        );

        if (typed === null) {
            return;
        }

        api('DELETE', `workspaces/${workspace.id}`, { confirm: typed })
            .then(() => {
                toast.success('Workspace deleted');
                router.visit('/projects');
            })
            .catch((e: unknown) => {
                toast.error(
                    isApiError(e) && e.status === 422
                        ? 'That name does not match.'
                        : 'Could not delete. Try again.',
                );
            });
    };

    return (
        <VennAppLayout title="Settings" scope={workspace.slug}>
            <Head title="Settings" />

            <div className="flex max-w-[1144px] flex-col gap-8">
                <Section
                    title="General"
                    body="Name and type of this workspace."
                >
                    <Row label="Workspace name">
                        <Field
                            label="Workspace name"
                            value={name}
                            error={errors.name}
                            onChange={(v) => {
                                setName(v);
                                setErrors((x) => ({ ...x, name: undefined }));
                            }}
                        />
                    </Row>
                    <Row label="URL">
                        <Field
                            label="URL"
                            prefix="venn.app/"
                            value={slug}
                            error={errors.slug}
                            onChange={(v) => {
                                setSlug(
                                    v.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                                );
                                setErrors((x) => ({ ...x, slug: undefined }));
                            }}
                        />
                    </Row>
                    <Row label="Type">
                        <span className="flex items-center gap-8 sm:w-64 sm:justify-between">
                            <span className="text-body text-text-body">
                                {workspace.type === 'personal'
                                    ? 'Just me'
                                    : 'Team'}
                            </span>
                            {workspace.type === 'personal' && (
                                <a
                                    href="/workspace"
                                    className="text-small font-semibold text-success underline"
                                >
                                    Switch to team
                                </a>
                            )}
                        </span>
                    </Row>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-[15px] py-2.5">
                        <span className="text-small text-text-muted">
                            Changes to name and URL apply after you save.
                        </span>
                        <button
                            type="button"
                            disabled={!dirty || saving}
                            onClick={save}
                            className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
                        >
                            {saving ? 'Saving…' : 'Save changes'}
                        </button>
                    </div>
                </Section>

                <Section title="Git" body="Where Venn reads your repositories.">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-[15px] py-2.5">
                        <span className="flex items-center gap-3">
                            <Icon name="github" size={18} />
                            <span>
                                <span className="block text-body font-medium">
                                    {github.connected
                                        ? `Connected as ${github.username}`
                                        : 'GitHub not connected'}
                                </span>
                                <span className="block text-caption text-text-muted">
                                    GitHub · public repositories only
                                </span>
                            </span>
                        </span>
                        {/* TODO(real): GitHub OAuth is still a placeholder. */}
                        <a
                            href="https://github.com/settings/applications"
                            target="_blank"
                            rel="noreferrer"
                            className={btnSecondary}
                        >
                            Manage on GitHub
                        </a>
                    </div>
                </Section>

                <Section title="Your data" body="Take a copy with you.">
                    <Row
                        label="Export workspace data"
                        hint="Projects, deploy history and settings as a .zip file."
                    >
                        {/* TODO(real): queue an export job and email the link. */}
                        <button
                            type="button"
                            onClick={() =>
                                toast(
                                    'Export is not ready yet. It ships with the real deploy history.',
                                )
                            }
                            className={btnSecondary}
                        >
                            Export
                        </button>
                    </Row>
                </Section>

                <Section title="Danger zone" body="Cannot be undone.">
                    <div className="rounded-card ring-1 ring-danger-border">
                        <Row
                            label="Delete workspace"
                            hint={
                                workspace.type === 'personal'
                                    ? 'Your personal workspace goes away when you delete your account.'
                                    : `Removes ${workspace.projects_count} projects and all their deploys. Projects on your computer stay.`
                            }
                        >
                            {workspace.type === 'personal' ? (
                                <a
                                    href="/settings/account"
                                    className="inline-flex h-8 items-center rounded-control border border-danger bg-surface px-3 text-small font-semibold text-danger hover:bg-danger-surface"
                                >
                                    Go to account
                                </a>
                            ) : (
                                <button
                                    type="button"
                                    onClick={remove}
                                    className="inline-flex h-8 items-center rounded-control border border-danger bg-surface px-3 text-small font-semibold text-danger hover:bg-danger-surface"
                                >
                                    Delete workspace
                                </button>
                            )}
                        </Row>
                    </div>
                </Section>
            </div>
        </VennAppLayout>
    );
}

function Field({
    label,
    value,
    onChange,
    error,
    prefix,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
    prefix?: string;
}) {
    return (
        <div className="sm:w-64">
            <div
                className={cn(
                    'flex h-10 items-center rounded-field border bg-surface px-3 focus-within:ring-2 focus-within:ring-ring',
                    error ? 'border-danger' : 'border-line-strong',
                )}
            >
                {prefix && (
                    <span className="text-body text-text-muted">{prefix}</span>
                )}
                <input
                    aria-label={label}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-full min-w-0 flex-1 bg-transparent text-body focus:outline-none"
                />
            </div>
            {error && <p className="mt-1 text-caption text-danger">{error}</p>}
        </div>
    );
}
