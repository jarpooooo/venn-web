import { Link } from '@inertiajs/react';
import { Icon } from '@/components/venn/icon';
import { ThemeToggle } from '@/components/venn/theme-toggle';
import { VennLogo } from '@/components/venn/venn-logo';

/**
 * Login dan akun (W06-W08): latar abu, kartu 400px di tengah, logo di atas.
 */
export default function VennAuthLayout({
    title,
    description,
    back = { label: 'Back to venn.dev', href: '/' },
    footnote = (
        <>
            Local projects need no account.{' '}
            <Link
                href="/download"
                className="hover:text-text-strong hover:underline"
            >
                Get the desktop app.
            </Link>
        </>
    ),
    children,
}: {
    title: string;
    description?: React.ReactNode;
    back?: { label: string; href: string };
    footnote?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="relative flex min-h-svh flex-col bg-surface-subtle px-4 text-text-strong">
            <div className="flex h-[74px] items-center justify-between sm:px-4">
                <Link
                    href={back.href}
                    className="inline-flex items-center gap-2 text-body font-medium text-text-strong hover:underline"
                >
                    <Icon name="arrowL" size={16} />
                    {back.label}
                </Link>
                <ThemeToggle />
            </div>

            <main className="flex flex-1 flex-col items-center justify-center py-10">
                <div className="w-full max-w-[400px] rounded-frame border border-line bg-surface px-6 pt-[31px] pb-7 sm:px-[31px]">
                    <div className="flex justify-center">
                        <VennLogo height={40} />
                    </div>
                    <h1 className="mt-3.5 text-center text-h3 font-bold text-text-strong">
                        {title}
                    </h1>
                    {description && (
                        <p className="mt-2 text-center text-small text-text-muted">
                            {description}
                        </p>
                    )}
                    <div className="mt-6">{children}</div>
                </div>
                {footnote && (
                    <p className="mt-5 text-center text-caption text-text-muted">
                        {footnote}
                    </p>
                )}
            </main>
        </div>
    );
}
