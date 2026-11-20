import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PrimaryButton, SwitchLine, TextField } from '@/components/venn/form';
import VennAuthLayout from '@/layouts/venn/auth-layout';
import { isEmail } from '@/lib/validation';

/** Best guess at the user's inbox for "Open email app" (W06e). */
function inboxUrl(email: string): string {
    const domain = email.split('@')[1] ?? '';

    if (domain === 'gmail.com' || domain === 'googlemail.com') {
        return 'https://mail.google.com/mail/u/0/#inbox';
    }

    if (/^(outlook|hotmail|live)\./.test(domain)) {
        return 'https://outlook.live.com/mail/';
    }

    if (domain.startsWith('yahoo.')) {
        return 'https://mail.yahoo.com/';
    }

    return 'mailto:';
}

/** W06c Forgot password + W06e Check your email. Real: Fortify POST /forgot-password. */
export default function ForgotPassword() {
    const form = useForm({ email: '' });
    const [clientError, setClientError] = useState<string | null>(null);
    const [sentTo, setSentTo] = useState<string | null>(null);

    const send = (onSent?: () => void) => {
        const email = form.data.email.trim().toLowerCase();

        if (!isEmail(email)) {
            setClientError('Enter a valid email address.');

            return;
        }

        form.transform(() => ({ email }));
        form.post('/forgot-password', {
            preserveScroll: true,
            onSuccess: () => {
                setSentTo(email);
                onSent?.();
            },
        });
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        send();
    };

    if (sentTo) {
        return (
            <VennAuthLayout
                title="Check your email"
                description={
                    <>
                        We sent a reset link to {sentTo}. It works for 30
                        minutes.
                    </>
                }
                footnote={null}
            >
                <Head title="Check your email" />

                <a
                    href={inboxUrl(sentTo)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 w-full items-center justify-center rounded-control bg-brand text-body font-semibold text-brand-fg transition-opacity hover:opacity-90"
                >
                    Open email app
                </a>

                <p className="mt-5 text-center text-small text-text-muted">
                    Didn&apos;t get it?{' '}
                    <button
                        type="button"
                        disabled={form.processing}
                        onClick={() =>
                            send(() =>
                                toast.success(`New link sent to ${sentTo}`),
                            )
                        }
                        className="font-semibold text-text-strong hover:underline disabled:opacity-40"
                    >
                        Resend link
                    </button>
                </p>
            </VennAuthLayout>
        );
    }

    return (
        <VennAuthLayout
            title="Reset your password"
            description="Enter the email you use for Venn. We'll send a link that works for 30 minutes."
            footnote={null}
        >
            <Head title="Reset password" />

            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="you@example.com"
                    value={form.data.email}
                    onChange={(e) => {
                        form.setData('email', e.target.value);
                        form.clearErrors();
                        setClientError(null);
                    }}
                    error={clientError ?? form.errors.email}
                />
                <PrimaryButton type="submit" loading={form.processing}>
                    Send reset link
                </PrimaryButton>
            </form>

            <SwitchLine
                text="Remembered it?"
                link="Back to sign in"
                href="/login"
            />
        </VennAuthLayout>
    );
}
