import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    GithubButton,
    OrDivider,
    PrimaryButton,
    SwitchLine,
    TextField,
} from '@/components/venn/form';
import VennAuthLayout from '@/layouts/venn/auth-layout';
import { DEMO_USER, isEmail, writeSession } from '@/lib/mock-auth';

/** W06 Sign in + W06b error state. Real: Fortify POST /login. */
export default function SignIn({ status }: { status?: string }) {
    const form = useForm({ email: '', password: '', remember: true });
    const [clientError, setClientError] = useState<string | null>(null);

    // Fortify puts both "wrong credentials" and throttling on `email`.
    const serverError = form.errors.email ?? form.errors.password;
    const error =
        clientError ??
        (serverError
            ? serverError.startsWith('Too many')
                ? serverError
                : 'Wrong email or password.'
            : null);
    const failed = error !== null;

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (!isEmail(form.data.email) || !form.data.password) {
            setClientError('Enter your email and password.');

            return;
        }

        form.transform((d) => ({ ...d, email: d.email.trim().toLowerCase() }));
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    const change =
        (k: 'email' | 'password') =>
        (e: React.ChangeEvent<HTMLInputElement>) => {
            form.setData(k, e.target.value);
            form.clearErrors();
            setClientError(null);
        };

    return (
        <VennAuthLayout
            title="Sign in to Venn"
            description="Deploy and monitor your projects from anywhere."
        >
            <Head title="Sign in" />

            {status && (
                <p
                    role="status"
                    className="mb-5 rounded-field border border-line bg-surface-subtle px-3.5 py-2.5 text-center text-caption text-success"
                >
                    {status}
                </p>
            )}

            <GithubButton
                onClick={() => {
                    // TODO(real): GitHub OAuth. Still the mock flow.
                    writeSession({
                        name: DEMO_USER.name,
                        email: DEMO_USER.email,
                    });
                    router.visit('/workspace');
                }}
            >
                Continue with GitHub
            </GithubButton>

            <OrDivider />

            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder={DEMO_USER.email}
                    value={form.data.email}
                    onChange={change('email')}
                    error={failed}
                />
                <TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••••"
                    value={form.data.password}
                    onChange={change('password')}
                    error={error ?? undefined}
                    aside={
                        <Link
                            href="/forgot-password"
                            className="text-caption font-medium text-text-strong underline"
                        >
                            {failed ? 'Reset password' : 'Forgot?'}
                        </Link>
                    }
                />
                <PrimaryButton
                    type="submit"
                    loading={form.processing}
                    className="mt-1"
                >
                    Sign in
                </PrimaryButton>
            </form>

            <SwitchLine
                text="New to Venn?"
                link="Create an account"
                href="/register"
            />
        </VennAuthLayout>
    );
}
