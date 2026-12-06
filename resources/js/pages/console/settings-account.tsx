import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/venn/confirm-delete-dialog';
import { ConfirmPasswordDialog } from '@/components/venn/confirm-password-dialog';
import {
    SettingsRow as Row,
    SettingsSection as Section,
} from '@/components/venn/settings-section';
import { Switch } from '@/components/venn/switch';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api, isApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

type Account = {
    id: string;
    name: string;
    email: string;
    email_verified: boolean;
    password_set: boolean;
    github: { connected: boolean; username: string | null };
};

const btnSecondary =
    'inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted';
const input =
    'h-10 w-full rounded-field border bg-surface px-3 text-body focus:ring-2 focus:ring-ring focus:outline-none sm:w-64';

/** W23 Account + W23b Delete account. Real: /api/v1/settings/account, /notification-settings. */
export default function SettingsAccount({
    account,
    notifications,
    workspace,
}: {
    account: Account;
    notifications: { in_app: boolean; email: boolean };
    workspace: { slug: string; projects_count: number } | null;
}) {
    const [name, setName] = useState(account.name);
    const [email, setEmail] = useState(account.email);
    const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
    const [saving, setSaving] = useState(false);
    const [notify, setNotify] = useState(notifications);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteError, setDeleteError] = useState<string>();
    const [passwordOpen, setPasswordOpen] = useState(false);
    const [passwordError, setPasswordError] = useState<string>();
    const dirty = name !== account.name || email !== account.email;
    const emailChanged =
        email.trim().toLowerCase() !== account.email.toLowerCase();

    /** Message for wrong password / rate limit, shared by both dialogs. */
    const passwordMessage = (e: unknown) =>
        isApiError(e) && e.status === 429
            ? 'Too many tries. Wait a minute and try again.'
            : isApiError(e)
              ? (e.errors.current_password?.[0] ??
                e.errors.confirm?.[0] ??
                e.message)
              : 'Something went wrong. Try again.';

    /** W23d: a new email needs the current password first. */
    const save = () => {
        if (emailChanged) {
            setPasswordError(undefined);
            setPasswordOpen(true);

            return;
        }

        void submitProfile();
    };

    const submitProfile = (currentPassword?: string) => {
        setSaving(true);

        return api<{ meta: { next?: string; mail_failed?: boolean } }>(
            'PATCH',
            'settings/account',
            currentPassword
                ? { name, email, current_password: currentPassword }
                : { name, email },
        )
            .then((res) => {
                setPasswordOpen(false);

                if (res.meta.next === 'verify_email') {
                    toast.success(
                        res.meta.mail_failed
                            ? 'Email saved, but the code did not go out. Resend it from the verify page.'
                            : `We sent a code to ${email}.`,
                    );
                    router.visit('/email/verify');

                    return;
                }

                toast.success('Profile saved');
                router.reload({ only: ['account', 'auth'] });
            })
            .catch((e: unknown) => {
                // Password problems belong in the open password dialog.
                if (
                    currentPassword &&
                    isApiError(e) &&
                    (e.status === 429 || e.errors.current_password)
                ) {
                    setPasswordError(passwordMessage(e));

                    return;
                }

                setPasswordOpen(false);

                if (isApiError(e) && e.status === 422) {
                    setErrors({
                        name: e.errors.name?.[0],
                        email: e.errors.email?.[0],
                    });
                } else if (isApiError(e) && e.status === 429) {
                    toast.error(
                        'Too many changes. Wait a minute and try again.',
                    );
                } else {
                    toast.error('Could not save. Try again.');
                }
            })
            .finally(() => setSaving(false));
    };

    const toggle = (key: 'in_app' | 'email', value: boolean) => {
        const next = { ...notify, [key]: value };
        setNotify(next);
        api('PUT', 'notification-settings', next).catch(() => {
            setNotify(notify);
            toast.error('Could not update notifications.');
        });
    };

    /** W23c: type your email + current password. */
    const remove = (currentPassword: string) =>
        api('DELETE', 'settings/account', {
            confirm: account.email,
            current_password: currentPassword,
        })
            .then(() => {
                window.location.href = '/';
            })
            .catch((e: unknown) => setDeleteError(passwordMessage(e)));

    const scope = workspace
        ? `workspace ${workspace.slug}, ${workspace.projects_count} ${workspace.projects_count === 1 ? 'project' : 'projects'}`
        : 'your workspace';

    return (
        <VennAppLayout title="Account" scope={workspace?.slug}>
            <Head title="Account" />

            <div className="flex max-w-[1144px] flex-col gap-8">
                <Section title="Profile" body="Your name and sign-in email.">
                    <Row label="Name">
                        <div>
                            <input
                                aria-label="Name"
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setErrors((x) => ({
                                        ...x,
                                        name: undefined,
                                    }));
                                }}
                                className={cn(
                                    input,
                                    errors.name
                                        ? 'border-danger'
                                        : 'border-line-strong',
                                )}
                            />
                            {errors.name && (
                                <p className="mt-1 text-caption text-danger">
                                    {errors.name}
                                </p>
                            )}
                        </div>
                    </Row>
                    <Row
                        label="Email"
                        hint="We send alerts and sign-in codes here."
                    >
                        <div className="flex flex-wrap items-center gap-3">
                            <span
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-control px-2 py-[3px] text-caption font-medium',
                                    account.email_verified
                                        ? 'bg-surface-muted text-text-body'
                                        : 'bg-warn-surface text-warn-fg',
                                )}
                            >
                                <span
                                    className={cn(
                                        'size-1.5 rounded-full',
                                        account.email_verified
                                            ? 'bg-success'
                                            : 'bg-warn-fg',
                                    )}
                                />
                                {account.email_verified
                                    ? 'Verified'
                                    : 'Not verified'}
                            </span>
                            <div>
                                <input
                                    aria-label="Email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setErrors((x) => ({
                                            ...x,
                                            email: undefined,
                                        }));
                                    }}
                                    className={cn(
                                        input,
                                        errors.email
                                            ? 'border-danger'
                                            : 'border-line-strong',
                                    )}
                                />
                                {errors.email && (
                                    <p className="mt-1 text-caption text-danger">
                                        {errors.email}
                                    </p>
                                )}
                            </div>
                        </div>
                    </Row>
                    <div className="flex flex-wrap items-center justify-between gap-3 px-[15px] py-2.5">
                        <span className="text-small text-text-muted">
                            Changing your email sends a new code to it.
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

                <Section title="Sign-in" body="How you log in to Venn.">
                    <Row
                        label="Password"
                        hint={
                            account.password_set
                                ? 'Set'
                                : 'Not set. You sign in with GitHub.'
                        }
                    >
                        <Link
                            href="/settings/password"
                            className={btnSecondary}
                        >
                            Change password
                        </Link>
                    </Row>
                    <Row
                        label="GitHub"
                        hint={
                            account.github.connected
                                ? `Signed in as ${account.github.username}`
                                : 'Not connected yet'
                        }
                    >
                        {/* TODO(real): GitHub OAuth is still a placeholder. */}
                        <a
                            href="https://github.com/settings/applications"
                            target="_blank"
                            rel="noreferrer"
                            className={btnSecondary}
                        >
                            Manage on GitHub
                        </a>
                    </Row>
                </Section>

                <Section title="Notifications" body="Where your alerts go.">
                    <Row
                        label="In-app alerts"
                        hint="Bell and badge inside Venn"
                    >
                        <Switch
                            label="In-app alerts"
                            checked={notify.in_app}
                            onChange={(v) => toggle('in_app', v)}
                        />
                    </Row>
                    <Row label="Email alerts" hint={account.email}>
                        <Switch
                            label="Email alerts"
                            checked={notify.email}
                            onChange={(v) => toggle('email', v)}
                        />
                    </Row>
                </Section>

                <Section title="Danger zone" body="Cannot be undone.">
                    <Row
                        label="Delete account"
                        hint={`Removes your account, ${scope} and all their deploys.`}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setDeleteError(undefined);
                                setDeleteOpen(true);
                            }}
                            className="inline-flex h-8 items-center rounded-control border border-danger bg-surface px-3 text-small font-semibold text-danger hover:bg-danger-surface"
                        >
                            Delete account
                        </button>
                    </Row>
                </Section>
            </div>

            <ConfirmDeleteDialog
                key={deleteOpen ? 'delete-open' : 'delete-closed'}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete your account?"
                body={`This removes your account, the ${scope} and all their deploys. We cannot restore them.`}
                confirmText={account.email}
                action="Delete account"
                onConfirm={remove}
                error={deleteError}
                withPassword
            />

            <ConfirmPasswordDialog
                key={passwordOpen ? 'password-open' : 'password-closed'}
                open={passwordOpen}
                onOpenChange={setPasswordOpen}
                body={`To use ${email.trim()} for sign-in and alerts, enter your current password. We then send a code to the new address.`}
                action="Change email"
                onConfirm={submitProfile}
                error={passwordError}
            />
        </VennAppLayout>
    );
}
