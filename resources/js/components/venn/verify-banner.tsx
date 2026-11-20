import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Banner,
    bannerPrimary,
    bannerSecondary,
} from '@/components/venn/banner';
import { api, isApiError } from '@/lib/api';

/** W11i: unverified accounts can't deploy; URL monitoring still works. */
export function VerifyBanner() {
    const { auth } = usePage<{
        auth: {
            user: { email: string; email_verified_at: string | null } | null;
        };
    }>().props;
    const [sending, setSending] = useState(false);

    if (!auth.user || auth.user.email_verified_at) {
        return null;
    }

    const resend = () => {
        setSending(true);
        api('POST', 'auth/resend-code')
            .then(() => toast.success(`New code sent to ${auth.user?.email}`))
            .catch((e: unknown) =>
                toast.error(
                    isApiError(e) && e.status === 429
                        ? 'Wait a minute before asking for a new code.'
                        : "We couldn't send the email. Try again in a moment.",
                ),
            )
            .finally(() => setSending(false));
    };

    return (
        <Banner
            icon="mail"
            title="Verify your email to deploy"
            actions={
                <>
                    <Link href="/email/verify" className={bannerPrimary}>
                        Enter code
                    </Link>
                    <button
                        type="button"
                        onClick={resend}
                        disabled={sending}
                        className={bannerSecondary}
                    >
                        Resend code
                    </button>
                </>
            }
        >
            Enter the 6-digit code we sent to {auth.user.email}. Monitoring a
            URL works without it.
        </Banner>
    );
}
