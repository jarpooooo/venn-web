import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    GithubButton,
    OrDivider,
    PrimaryButton,
    SwitchLine,
    TextField,
} from '@/components/venn/form';
import VennAuthLayout from '@/layouts/venn/auth-layout';
import {
    checkCredentials,
    DEMO_USER,
    isEmail,
    writeSession,
} from '@/lib/mock-auth';

/** W06 Sign in + W06b error state. */
export default function SignIn() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (!isEmail(email) || !password) {
            setError('Enter your email and password.');

            return;
        }

        setLoading(true);
        // Jeda kecil supaya terasa seperti request.
        window.setTimeout(() => {
            setLoading(false);

            if (!checkCredentials(email, password)) {
                setError('Wrong email or password.');

                return;
            }

            writeSession({ email: email.trim().toLowerCase() });
            router.visit('/workspace');
        }, 500);
    };

    const failed = error !== null;

    return (
        <VennAuthLayout
            title="Sign in to Venn"
            description="Deploy and monitor your projects from anywhere."
        >
            <Head title="Sign in" />

            <GithubButton
                onClick={() => {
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
                    value={email}
                    onChange={(e) => {
                        setEmail(e.target.value);
                        setError(null);
                    }}
                    error={failed}
                />
                <TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••••"
                    value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        setError(null);
                    }}
                    error={error ?? undefined}
                    aside={
                        <Link
                            href="#"
                            className="text-caption font-medium text-text-strong underline"
                        >
                            {failed ? 'Reset password' : 'Forgot?'}
                        </Link>
                    }
                />
                <PrimaryButton type="submit" loading={loading} className="mt-1">
                    Sign in
                </PrimaryButton>
            </form>

            <SwitchLine
                text="New to Venn?"
                link="Create an account"
                href="/signup"
            />
        </VennAuthLayout>
    );
}
