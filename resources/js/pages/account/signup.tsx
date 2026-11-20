import { Head, router } from '@inertiajs/react';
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

type Errors = Partial<Record<'name' | 'email' | 'password', string>>;

/** W07 Sign up. */
export default function SignUp() {
    const [values, setValues] = useState({ name: '', email: '', password: '' });
    const [errors, setErrors] = useState<Errors>({});
    const [loading, setLoading] = useState(false);

    const set =
        (k: keyof typeof values) =>
        (e: React.ChangeEvent<HTMLInputElement>) => {
            setValues((v) => ({ ...v, [k]: e.target.value }));
            setErrors((x) => ({ ...x, [k]: undefined }));
        };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const next: Errors = {};

        if (!values.name.trim()) {
            next.name = 'Enter your name.';
        }

        if (!isEmail(values.email)) {
            next.email = 'Enter a valid email address.';
        } else if (values.email.trim().toLowerCase() === DEMO_USER.email) {
            next.email =
                'An account with this email already exists. Sign in instead.';
        }

        if (values.password.length < 8) {
            next.password = 'Use at least 8 characters.';
        }

        setErrors(next);

        if (Object.keys(next).length > 0) {
            return;
        }

        setLoading(true);
        window.setTimeout(() => {
            writeSession({
                name: values.name.trim(),
                email: values.email.trim().toLowerCase(),
                password: values.password,
            });
            router.visit('/verify');
        }, 500);
    };

    return (
        <VennAuthLayout
            title="Create your Venn account"
            description="One account for the web, desktop and mobile app."
        >
            <Head title="Sign up" />

            <GithubButton
                onClick={() => {
                    writeSession({
                        name: DEMO_USER.name,
                        email: DEMO_USER.email,
                    });
                    router.visit('/workspace');
                }}
            >
                Sign up with GitHub
            </GithubButton>

            <OrDivider />

            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <TextField
                    label="Name"
                    autoComplete="name"
                    placeholder={DEMO_USER.name}
                    value={values.name}
                    onChange={set('name')}
                    error={errors.name}
                />
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder={DEMO_USER.email}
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
                By creating an account, you agree to the Terms and Privacy
                Policy.
            </p>

            <SwitchLine
                text="Already have an account?"
                link="Sign in"
                href="/signin"
            />
        </VennAuthLayout>
    );
}
