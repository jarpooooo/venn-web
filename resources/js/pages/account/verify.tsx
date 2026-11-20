import { Head, router, usePage } from '@inertiajs/react';
import { OTPInput, type SlotProps } from 'input-otp';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PrimaryButton } from '@/components/venn/form';
import { Icon } from '@/components/venn/icon';
import VennAuthLayout from '@/layouts/venn/auth-layout';
import { api, isApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

// Server allows 1 resend per minute.
const RESEND_SECONDS = 60;

/** Dark toast from W08c / W08d. */
function notify(message: string, icon: 'check' | 'clock') {
    toast(message, {
        icon: <Icon name={icon} size={16} />,
        position: 'bottom-center',
        className: '!bg-brand !text-brand-fg !border-0 !rounded-[10px]',
    });
}

/**
 * W08 Verify email, W08b wrong code, W08c code resent, W08d wait a minute,
 * W08e email failed. Real: /api/v1/auth/verify-email and /resend-code.
 */
export default function Verify({
    mailFailed = false,
}: {
    mailFailed?: boolean;
}) {
    const { auth } = usePage<{ auth: { user: { email: string } | null } }>()
        .props;
    const email = auth.user?.email ?? 'your email';
    const [failed, setFailed] = useState(mailFailed);
    const [code, setCode] = useState('');
    const [wrong, setWrong] = useState(false);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown <= 0) {
            return;
        }

        const id = window.setTimeout(() => setCooldown((s) => s - 1), 1000);

        return () => window.clearTimeout(id);
    }, [cooldown]);

    const verify = (value: string) => {
        if (value.length < 6) {
            return;
        }

        setLoading(true);
        api('POST', 'auth/verify-email', { code: value })
            .then(() => router.visit('/workspace'))
            .catch((e: unknown) => {
                if (isApiError(e) && e.status === 401) {
                    router.visit('/login');

                    return;
                }

                setWrong(true);
                setMessage(
                    isApiError(e)
                        ? (e.errors.code?.[0] ?? e.message)
                        : 'Something went wrong. Try again.',
                );
            })
            .finally(() => setLoading(false));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        verify(code);
    };

    const resend = () => {
        if (cooldown > 0) {
            notify('Wait a minute before asking for a new code.', 'clock');

            return;
        }

        setSending(true);
        api('POST', 'auth/resend-code')
            .then(() => {
                setFailed(false);
                setCode('');
                setWrong(false);
                setCooldown(RESEND_SECONDS);
                notify(`New code sent to ${email}`, 'check');
            })
            .catch((e: unknown) => {
                if (isApiError(e) && e.status === 429) {
                    setCooldown(RESEND_SECONDS);
                    notify(
                        'Wait a minute before asking for a new code.',
                        'clock',
                    );
                } else {
                    setFailed(true);
                }
            })
            .finally(() => setSending(false));
    };

    const changeEmail = () => {
        // Sign out of the unverified account, then start over.
        router.post(
            '/logout',
            {},
            { onSuccess: () => router.visit('/register') },
        );
    };

    if (failed) {
        return (
            <VennAuthLayout
                title="We couldn't send the email"
                description="Your account is saved, but the code didn't go out. Try again in a moment."
                back={{ label: 'Back to sign up', href: '/register' }}
                footnote={null}
            >
                <Head title="Email failed" />

                <PrimaryButton type="button" loading={sending} onClick={resend}>
                    Try again
                </PrimaryButton>

                <p className="mt-6 text-center text-small text-text-muted">
                    Wrong address?{' '}
                    <button
                        type="button"
                        onClick={changeEmail}
                        className="font-semibold text-text-strong hover:underline"
                    >
                        Change email
                    </button>
                </p>
            </VennAuthLayout>
        );
    }

    return (
        <VennAuthLayout
            title="Check your email"
            description={<>Enter the 6-digit code we sent to {email}.</>}
            back={{ label: 'Back to sign up', href: '/register' }}
            footnote="The code expires in 10 minutes."
        >
            <Head title="Verify email" />

            <form onSubmit={submit}>
                <OTPInput
                    value={code}
                    onChange={(v) => {
                        setCode(v.replace(/\D/g, ''));
                        setWrong(false);
                    }}
                    onComplete={verify}
                    maxLength={6}
                    inputMode="numeric"
                    pattern="^\d+$"
                    autoFocus
                    aria-label="Verification code"
                    aria-invalid={wrong}
                    containerClassName="flex justify-center gap-3"
                    render={({ slots }) => (
                        <>
                            {slots.map((slot, i) => (
                                <CodeBox key={i} {...slot} wrong={wrong} />
                            ))}
                        </>
                    )}
                />
                {wrong && (
                    <p
                        role="alert"
                        className="mt-3 text-center text-caption text-danger"
                    >
                        {message || 'That code is wrong.'}
                    </p>
                )}

                <PrimaryButton
                    type="submit"
                    loading={loading}
                    disabled={code.length < 6}
                    className="mt-7"
                >
                    Verify email
                </PrimaryButton>
            </form>

            <p className="mt-6 text-center text-small text-text-muted">
                Didn&apos;t get the code?{' '}
                <button
                    type="button"
                    onClick={resend}
                    disabled={sending}
                    aria-disabled={cooldown > 0}
                    className={cn(
                        'font-semibold text-text-strong hover:underline',
                        cooldown > 0 && 'opacity-40 hover:no-underline',
                    )}
                >
                    Resend code
                </button>
            </p>
        </VennAuthLayout>
    );
}

function CodeBox({
    char,
    isActive,
    hasFakeCaret,
    wrong,
}: SlotProps & { wrong: boolean }) {
    return (
        <div
            className={cn(
                'relative flex h-[52px] w-11 items-center justify-center rounded-field bg-surface text-h4 font-semibold text-text-strong transition-colors',
                wrong
                    ? 'border border-danger'
                    : isActive
                      ? 'border-2 border-brand'
                      : 'border border-line-strong',
            )}
        >
            {char}
            {hasFakeCaret && (
                <span className="absolute h-5 w-px animate-caret-blink bg-text-strong" />
            )}
        </div>
    );
}
