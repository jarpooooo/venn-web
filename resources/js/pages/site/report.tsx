import { Head, Link } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Icon } from '@/components/venn/icon';
import { api, isApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

const container = 'mx-auto w-full max-w-[680px] px-4 md:px-0';
const field =
    'mt-2 w-full rounded-field border bg-surface px-3 text-body text-text-strong placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none';

const REASONS: [string, string][] = [
    ['phishing', 'Phishing or impersonation'],
    ['malware', 'Malware or harmful download'],
    ['spam', 'Spam or scam'],
    ['attack', 'Attacks other systems'],
    ['illegal', 'Illegal or harmful content'],
    ['other', 'Something else'],
];

type Errors = Partial<Record<'url' | 'reason' | 'details' | 'email', string>>;

/** W25 Report a project + W25b Report sent. Real: POST /api/v1/reports (emails the team). */
export default function Report() {
    const [form, setForm] = useState({
        url: '',
        reason: 'phishing',
        details: '',
        email: '',
    });
    const [errors, setErrors] = useState<Errors>({});
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [failed, setFailed] = useState<string>();

    const set = (k: keyof typeof form) => (v: string) => {
        setForm((f) => ({ ...f, [k]: v }));
        setErrors((e) => ({ ...e, [k]: undefined }));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setFailed(undefined);
        api('POST', 'reports', {
            url: form.url.trim(),
            reason: form.reason,
            details: form.details.trim() || null,
            email: form.email.trim() || null,
        })
            .then(() => {
                setSent(true);
                window.scrollTo({ top: 0 });
            })
            .catch((err: unknown) => {
                if (isApiError(err) && err.status === 422) {
                    setErrors(
                        Object.fromEntries(
                            Object.entries(err.errors).map(([k, v]) => [
                                k,
                                v[0],
                            ]),
                        ),
                    );
                } else if (isApiError(err) && err.status === 429) {
                    setFailed(
                        'Too many reports from you. Wait a minute and try again.',
                    );
                } else {
                    setFailed(
                        isApiError(err)
                            ? err.message
                            : 'Could not send. Try again.',
                    );
                }
            })
            .finally(() => setBusy(false));
    };

    if (sent) {
        return (
            <>
                <Head title="Report sent" />
                <div className={cn(container, 'pt-12 pb-24 lg:pt-[70px]')}>
                    <h1 className="font-display text-[40px] leading-tight font-bold text-text-strong md:text-[44px]">
                        Report sent
                    </h1>
                    <p className="mt-3 text-lead text-text-muted">
                        Thanks. A person on the Venn team will read it.
                    </p>
                    <div className="mt-8 rounded-[14px] border border-line bg-surface p-6 sm:p-8">
                        <p className="flex items-center gap-3 text-[18px] font-semibold">
                            <span className="flex size-8 items-center justify-center rounded-full border-2 border-success text-success">
                                <Icon name="check" size={16} />
                            </span>
                            We got your report
                        </p>
                        <p className="mt-4 text-small text-text-body">
                            We check reports against the Terms of use and may
                            suspend the project. We only email you if we need
                            more details.
                        </p>
                        <div className="mt-5 flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setForm({
                                        url: '',
                                        reason: 'phishing',
                                        details: '',
                                        email: '',
                                    });
                                    setSent(false);
                                }}
                                className="inline-flex h-9 items-center rounded-control bg-brand px-4 text-small font-semibold text-brand-fg hover:opacity-90"
                            >
                                Report another project
                            </button>
                            <Link
                                href="/terms#acceptable-use"
                                className="inline-flex h-9 items-center rounded-control border border-line-strong bg-surface px-4 text-small font-semibold hover:bg-surface-muted"
                            >
                                Read the terms
                            </Link>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Report a project" />
            <div className={cn(container, 'pt-12 pb-24 lg:pt-[70px]')}>
                <h1 className="font-display text-[40px] leading-tight font-bold text-text-strong md:text-[44px]">
                    Report a project
                </h1>
                <p className="mt-3 text-lead text-text-muted">
                    Tell us about a project deployed with Venn that breaks the
                    acceptable use rules. We read every report.
                </p>

                <form
                    onSubmit={submit}
                    noValidate
                    className="mt-8 flex flex-col gap-5 rounded-[14px] border border-line bg-surface p-6 sm:p-8"
                >
                    <div>
                        <label
                            htmlFor="r-url"
                            className="text-caption font-medium text-text-body"
                        >
                            Project address
                        </label>
                        <input
                            id="r-url"
                            type="url"
                            inputMode="url"
                            placeholder="https://name.vercel.app"
                            value={form.url}
                            onChange={(e) => set('url')(e.target.value)}
                            aria-invalid={!!errors.url}
                            className={cn(
                                field,
                                'h-10',
                                errors.url
                                    ? 'border-danger'
                                    : 'border-line-strong',
                            )}
                        />
                        {errors.url && (
                            <p className="mt-2 text-caption text-danger">
                                {errors.url}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="r-reason"
                            className="text-caption font-medium text-text-body"
                        >
                            What&apos;s the problem?
                        </label>
                        <select
                            id="r-reason"
                            value={form.reason}
                            onChange={(e) => set('reason')(e.target.value)}
                            className={cn(field, 'h-10 border-line-strong')}
                        >
                            {REASONS.map(([v, l]) => (
                                <option key={v} value={v}>
                                    {l}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="r-details"
                            className="text-caption font-medium text-text-body"
                        >
                            Details
                        </label>
                        <textarea
                            id="r-details"
                            rows={4}
                            maxLength={2000}
                            placeholder="What did you see? For example, a page that asks for a password."
                            value={form.details}
                            onChange={(e) => set('details')(e.target.value)}
                            className={cn(
                                field,
                                'resize-y py-2.5',
                                errors.details
                                    ? 'border-danger'
                                    : 'border-line-strong',
                            )}
                        />
                        {errors.details && (
                            <p className="mt-2 text-caption text-danger">
                                {errors.details}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="r-email"
                            className="text-caption font-medium text-text-body"
                        >
                            Your email (optional)
                        </label>
                        <input
                            id="r-email"
                            type="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={(e) => set('email')(e.target.value)}
                            aria-invalid={!!errors.email}
                            className={cn(
                                field,
                                'h-10',
                                errors.email
                                    ? 'border-danger'
                                    : 'border-line-strong',
                            )}
                        />
                        <p
                            className={cn(
                                'mt-2 text-caption',
                                errors.email
                                    ? 'text-danger'
                                    : 'text-text-muted',
                            )}
                        >
                            {errors.email ??
                                'Only used if we need to ask you something. The project owner never sees it.'}
                        </p>
                    </div>

                    {failed && (
                        <p
                            role="alert"
                            className="rounded-field bg-danger-surface px-3 py-2 text-small text-danger"
                        >
                            {failed}
                        </p>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex h-10 items-center gap-2 rounded-control bg-brand px-4 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-60"
                        >
                            {busy && (
                                <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                            )}
                            Send report
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}
