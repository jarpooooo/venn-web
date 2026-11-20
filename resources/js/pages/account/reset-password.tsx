import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { PrimaryButton, TextField } from '@/components/venn/form';
import VennAuthLayout from '@/layouts/venn/auth-layout';
import { cn } from '@/lib/utils';

const MIN_LENGTH = 8;
const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'] as const;

/** 0..4 bars: length, then length 12+, mixed case, digit or symbol. */
function strength(pw: string): number {
    if (pw.length < MIN_LENGTH) {
        return 0;
    }

    let score = 1;

    if (pw.length >= 12) {
        score++;
    }

    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) {
        score++;
    }

    if (/\d|[^A-Za-z0-9]/.test(pw)) {
        score++;
    }

    return score;
}

function ShowToggle({
    shown,
    onToggle,
}: {
    shown: boolean;
    onToggle: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className="text-small font-semibold text-text-body hover:text-text-strong"
        >
            {shown ? 'Hide' : 'Show'}
        </button>
    );
}

/** W06d Set a new password. Real: Fortify POST /reset-password. */
export default function ResetPassword({
    email,
    token,
}: {
    email: string;
    token: string;
}) {
    const form = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });
    const [show, setShow] = useState({ password: false, confirm: false });

    const pw = form.data.password;
    const confirm = form.data.password_confirmation;
    const score = strength(pw);
    const matches = confirm.length > 0 && confirm === pw;
    const tooShort = pw.length > 0 && pw.length < MIN_LENGTH;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/reset-password', {
            onFinish: () => form.reset('password', 'password_confirmation'),
        });
    };

    return (
        <VennAuthLayout
            title="Set a new password"
            description={
                <>
                    For {email}, at least {MIN_LENGTH} characters.
                </>
            }
            footnote={null}
        >
            <Head title="Set a new password" />

            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <TextField
                    label="New password"
                    type={show.password ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoFocus
                    value={pw}
                    onChange={(e) => {
                        form.setData('password', e.target.value);
                        form.clearErrors('password');
                    }}
                    error={form.errors.password ?? form.errors.email}
                    trailing={
                        <ShowToggle
                            shown={show.password}
                            onToggle={() =>
                                setShow((s) => ({
                                    ...s,
                                    password: !s.password,
                                }))
                            }
                        />
                    }
                    below={
                        pw.length > 0 &&
                        !form.errors.password && (
                            <>
                                <div className="mt-2 grid grid-cols-4 gap-2">
                                    {[1, 2, 3, 4].map((i) => (
                                        <span
                                            key={i}
                                            className={cn(
                                                'h-1 rounded-[2px]',
                                                i <= score
                                                    ? tooShort
                                                        ? 'bg-danger'
                                                        : 'bg-success'
                                                    : 'bg-line',
                                            )}
                                        />
                                    ))}
                                </div>
                                <p
                                    className={cn(
                                        'mt-2 text-caption font-medium',
                                        score === 0
                                            ? 'text-danger'
                                            : 'text-success',
                                    )}
                                >
                                    {LABELS[score]} · {pw.length} characters
                                </p>
                            </>
                        )
                    }
                />
                <TextField
                    label="Confirm password"
                    type={show.confirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) =>
                        form.setData('password_confirmation', e.target.value)
                    }
                    error={
                        confirm.length > 0 && !matches
                            ? "Passwords don't match."
                            : undefined
                    }
                    trailing={
                        <ShowToggle
                            shown={show.confirm}
                            onToggle={() =>
                                setShow((s) => ({ ...s, confirm: !s.confirm }))
                            }
                        />
                    }
                    below={
                        matches && (
                            <p className="mt-2 text-caption font-medium text-success">
                                Passwords match
                            </p>
                        )
                    }
                />

                <p className="text-caption text-text-muted">
                    You&apos;ll be signed out on your other devices.
                </p>

                <PrimaryButton
                    type="submit"
                    loading={form.processing}
                    disabled={score === 0 || !matches}
                >
                    Update password
                </PrimaryButton>
            </form>

            <p className="mt-5 text-center text-small text-text-muted">
                This link works for 30 minutes after we sent it.
            </p>
        </VennAuthLayout>
    );
}
