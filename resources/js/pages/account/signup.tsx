import { Head, Link, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    GithubButton,
    OrDivider,
    PrimaryButton,
    SwitchLine,
    TextField,
} from '@/components/venn/form';
import VennAuthLayout from '@/layouts/venn/auth-layout';
import { toast } from 'sonner';
import { isEmail } from '@/lib/validation';

type Errors = Partial<Record<'name' | 'email' | 'password', string>>;

/** W07 Sign up. Posts to Fortify /register, which mails a 6-digit code. */
export default function SignUp() {
    const form = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });
    const values = form.data;
    const [clientErrors, setClientErrors] = useState<Errors>({});
    const errors: Errors = {
        name: clientErrors.name ?? form.errors.name,
        email: clientErrors.email ?? form.errors.email,
        password: clientErrors.password ?? form.errors.password,
    };

    const set =
        (k: 'name' | 'email' | 'password') =>
        (e: React.ChangeEvent<HTMLInputElement>) => {
            form.setData(k, e.target.value);
            form.clearErrors(k);
            setClientErrors((x) => ({ ...x, [k]: undefined }));
        };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const next: Errors = {};

        if (!values.name.trim()) {
            next.name = 'Enter your name.';
        }

        if (!isEmail(values.email)) {
            next.email = 'Enter a valid email address.';
        }

        if (values.password.length < 8) {
            next.password = 'Use at least 8 characters.';
        }

        setClientErrors(next);

        if (Object.keys(next).length > 0) {
            return;
        }

        // Fortify needs a confirmation field; the W07 design has one password box.
        form.transform((d) => ({
            ...d,
            email: d.email.trim().toLowerCase(),
            password_confirmation: d.password,
        }));
        // Fortify redirects: /dashboard -> not verified -> /email/verify (W08).
        form.post('/register');
    };
    const loading = form.processing;

    return (
        <VennAuthLayout
            title="Create your Venn account"
            description="One account for the web dashboard and the desktop app."
        >
            <Head title="Sign up" />

            <GithubButton
                onClick={() =>
                    // TODO(real): GitHub OAuth. Not built yet, so say so instead of faking it.
                    toast(
                        'GitHub sign-in is coming soon. Use your email for now.',
                    )
                }
            >
                Sign up with GitHub
            </GithubButton>

            <OrDivider />

            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <TextField
                    label="Name"
                    autoComplete="name"
                    placeholder="Your name"
                    value={values.name}
                    onChange={set('name')}
                    error={errors.name}
                />
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={values.email}
                    onChange={set('email')}
                    error={errors.email}
                />
                <TextField
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••••"
                    value={values.password}
                    onChange={set('password')}
                    error={errors.password}
                    hint="At least 8 characters."
                />
                <PrimaryButton type="submit" loading={loading} className="mt-2">
                    Create account
                </PrimaryButton>
            </form>

            <p className="mx-auto mt-3.5 max-w-[300px] text-center text-caption text-text-muted">
                By creating an account, you agree to the{' '}
                <Link
                    href="/terms"
                    className="underline hover:text-text-strong"
                >
                    Terms
                </Link>{' '}
                and{' '}
                <Link
                    href="/privacy"
                    className="underline hover:text-text-strong"
                >
                    Privacy Policy
                </Link>
                .
            </p>

            <SwitchLine
                text="Already have an account?"
                link="Sign in"
                href="/login"
            />
        </VennAuthLayout>
    );
}
