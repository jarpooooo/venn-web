import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/venn/theme-toggle';
import { clearSession, DEMO_USER, readSession } from '@/lib/mock-auth';

/** W09-W10: bar atas (Step x of 2 + akun), isi 600px di tengah. */
export default function OnboardingLayout({
    step,
    title,
    description,
    children,
}: {
    step: 1 | 2;
    title: string;
    description: string;
    children: React.ReactNode;
}) {
    const [email, setEmail] = useState(DEMO_USER.email);

    useEffect(() => {
        setEmail(readSession()?.email ?? DEMO_USER.email);
    }, []);

    const signOut = () => {
        clearSession();
        router.visit('/signin');
    };

    return (
        <div className="flex min-h-svh flex-col bg-surface-subtle px-4 text-text-strong sm:px-8">
            <header className="flex h-[80px] items-center justify-between gap-4 text-small">
                <p className="font-medium text-text-muted">Step {step} of 2</p>
                <div className="flex items-center gap-4">
                    <span className="hidden text-text-muted sm:inline">
                        {email}
                    </span>
                    <button
                        type="button"
                        onClick={signOut}
                        className="font-semibold text-text-strong hover:underline"
                    >
                        Sign out
                    </button>
                    <ThemeToggle />
                </div>
            </header>

            <main className="flex flex-1 items-center justify-center pb-20">
                <div className="w-full max-w-[600px]">
                    <h1 className="text-[24px] font-bold text-text-strong sm:text-[28px]">
                        {title}
                    </h1>
                    <p className="mt-2 text-nav text-text-muted">
                        {description}
                    </p>
                    <div className="mt-7">{children}</div>
                </div>
            </main>
        </div>
    );
}
