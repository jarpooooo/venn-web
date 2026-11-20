import { Head, router } from '@inertiajs/react';
import { OTPInput, type SlotProps } from 'input-otp';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PrimaryButton } from '@/components/venn/form';
import VennAuthLayout from '@/layouts/venn/auth-layout';
import { DEMO_USER, readSession, VALID_CODE } from '@/lib/mock-auth';
import { cn } from '@/lib/utils';

const RESEND_SECONDS = 30;

/** W08 Verify email + W08b wrong code. */
export default function Verify() {
    const [email, setEmail] = useState(DEMO_USER.email);
    const [code, setCode] = useState('');
    const [wrong, setWrong] = useState(false);
    const [loading, setLoading] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        setEmail(readSession()?.email ?? DEMO_USER.email);
    }, []);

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
        window.setTimeout(() => {
            setLoading(false);

            if (value !== VALID_CODE) {
                setWrong(true);

                return;
            }

            router.visit('/workspace');
        }, 500);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        verify(code);
    };

    const resend = () => {
        setCode('');
        setWrong(false);
        setCooldown(RESEND_SECONDS);
        toast.success(`New code sent to ${email}`);
    };

    return (
        <VennAuthLayout
            title="Check your email"
            description={<>Enter the 6-digit code we sent to {email}.</>}
            back={{ label: 'Back to sign up', href: '/signup' }}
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
                        Wrong or expired code. Send a new one below.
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
                    disabled={cooldown > 0}
                    className="font-semibold text-text-strong hover:underline disabled:text-text-muted disabled:no-underline"
                >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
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
