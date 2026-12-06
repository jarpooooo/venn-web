import { Head, Link, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/venn/form';
import { SettingsSection as Section } from '@/components/venn/settings-section';
import VennAppLayout from '@/layouts/venn/app-layout';
import { useCurrentUser } from '@/lib/current-user';

const MIN_LENGTH = 8;

/**
 * Change password in the Venn style (replaces the starter kit page in the
 * account flow). Saves through PUT /settings/password (current password, min 8, confirmed; signs out other devices;
 * 6 tries a minute).
 */
export default function SettingsPassword() {
    const { user, workspace } = useCurrentUser();
    const [shown, setShown] = useState(false);
    const form = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });
    const verified = !!user?.email_verified_at;
    const pw = form.data.password;
    const matches =
        form.data.password_confirmation.length > 0 &&
        form.data.password_confirmation === pw;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put('/settings/password', {
            preserveScroll: true,
            onSuccess: () => form.reset(),
            onError: () => form.reset('password', 'password_confirmation'),
        });
    };

    const toggle = (
        <button
            type="button"
            onClick={() => setShown((s) => !s)}
            className="text-small font-semibold text-text-body hover:text-text-strong"
        >
            {shown ? 'Hide' : 'Show'}
        </button>
    );

    return (
        <VennAppLayout title="Change password" scope={workspace?.slug}>
            <Head title="Change password" />

            <div className="flex max-w-[1144px] flex-col gap-8">
                <Section
                    title="Password"
                    body="Use at least 8 characters. Other devices get signed out."
                >
                    {verified ? (
                        <form
                            onSubmit={submit}
                            noValidate
                            className="flex flex-col gap-4 px-[15px] py-4 sm:max-w-[420px]"
                        >
                            <TextField
                                label="Current password"
                                type={shown ? 'text' : 'password'}
                                autoComplete="current-password"
                                value={form.data.current_password}
                                onChange={(e) =>
                                    form.setData(
                                        'current_password',
                                        e.target.value,
                                    )
                                }
                                error={form.errors.current_password}
                                trailing={toggle}
                            />
                            <TextField
                                label="New password"
                                type={shown ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={pw}
                                onChange={(e) =>
                                    form.setData('password', e.target.value)
                                }
                                error={form.errors.password}
                                hint={
                                    pw.length > 0 && pw.length < MIN_LENGTH
                                        ? `${MIN_LENGTH - pw.length} more characters`
                                        : undefined
                                }
                            />
                            <TextField
                                label="Confirm new password"
                                type={shown ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={form.data.password_confirmation}
                                onChange={(e) =>
                                    form.setData(
                                        'password_confirmation',
                                        e.target.value,
                                    )
                                }
                                error={
                                    form.data.password_confirmation.length >
                                        0 && !matches
                                        ? "Passwords don't match."
                                        : undefined
                                }
                            />
                            <div className="flex items-center gap-3 pt-1">
                                <button
                                    type="submit"
                                    disabled={
                                        form.processing ||
                                        pw.length < MIN_LENGTH ||
                                        !matches ||
                                        !form.data.current_password
                                    }
                                    className="inline-flex h-9 items-center rounded-control bg-brand px-3.5 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
                                >
                                    {form.processing
                                        ? 'Saving…'
                                        : 'Change password'}
                                </button>
                                <Link
                                    href="/settings/account"
                                    className="text-small font-semibold text-text-muted hover:text-text-strong"
                                >
                                    Cancel
                                </Link>
                            </div>
                            <p className="text-caption text-text-muted">
                                Forgot it?{' '}
                                <Link
                                    href="/forgot-password"
                                    className="font-semibold text-text-strong underline"
                                >
                                    Reset it by email
                                </Link>
                                .
                            </p>
                        </form>
                    ) : (
                        <p className="px-[15px] py-4 text-small text-text-body">
                            Verify your email before changing your password.{' '}
                            <Link
                                href="/email/verify"
                                className="font-semibold text-text-strong underline"
                            >
                                Enter the code
                            </Link>
                        </p>
                    )}
                </Section>
            </div>
        </VennAppLayout>
    );
}
