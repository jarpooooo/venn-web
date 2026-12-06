import { Head, Link, router, usePage } from '@inertiajs/react';
import { useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Banner, bannerSecondary } from '@/components/venn/banner';
import { Icon } from '@/components/venn/icon';
import VennAppLayout from '@/layouts/venn/app-layout';
import { api, isApiError } from '@/lib/api';
import { useUsage } from '@/lib/use-usage';
import { cn } from '@/lib/utils';
import { ago } from '@/types/console';
import { VerifyBanner } from '@/components/venn/verify-banner';

type Repo = {
    name: string;
    owner: string;
    full_name: string;
    language: string;
    default_branch: string;
    updated_at: string;
    supported: boolean;
    imported: boolean;
};

type Source = 'github' | 'url';

/** /projects/new: W11g Monitor a URL (+ W11j/W11k errors), W11f Import from GitHub. */
export default function NewProject({
    repos,
    githubConnected,
}: {
    repos: Repo[];
    githubConnected: boolean;
}) {
    const { url } = usePage();
    const source: Source =
        new URLSearchParams(url.split('?')[1] ?? '').get('source') === 'github'
            ? 'github'
            : 'url';
    const { projects: p } = useUsage();
    const full = p.used >= p.limit;

    return (
        <VennAppLayout
            title={source === 'github' ? 'Import from GitHub' : 'New project'}
        >
            <Head
                title={
                    source === 'github' ? 'Import from GitHub' : 'New project'
                }
            />
            <VerifyBanner />
            {full && (
                <Banner
                    icon="warn"
                    title="Project limit reached"
                    actions={
                        <Link href="/projects" className={bannerSecondary}>
                            Manage projects
                        </Link>
                    }
                >
                    You&apos;re using {p.used} of {p.limit} projects. Delete one
                    to add another.
                </Banner>
            )}
            {source === 'github' ? (
                <ImportFromGithub
                    disabled={full}
                    repos={repos}
                    connected={githubConnected}
                />
            ) : (
                <MonitorUrl disabled={full} />
            )}
        </VennAppLayout>
    );
}

/* ---------- W11g / W11j / W11k ---------- */

const INTERVALS = [1, 5, 10, 30] as const;

/** Client-side mirror of App\Rules\PublicUrl for instant feedback. */
function looksPrivate(raw: string): boolean {
    let host = '';

    try {
        host = new URL(raw).hostname.toLowerCase().replace(/^\[|\]$/g, '');
    } catch {
        return false;
    }

    return (
        host === 'localhost' ||
        /\.(localhost|local|internal)$/.test(host) ||
        host.startsWith('127.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        host.startsWith('169.254.') ||
        host.startsWith('0.') ||
        host === '::1' ||
        /^f[cd][0-9a-f]{2}:/.test(host)
    );
}

function MonitorUrl({ disabled }: { disabled: boolean }) {
    const [name, setName] = useState('');
    const [target, setTarget] = useState('');
    const [interval, setInterval] = useState<(typeof INTERVALS)[number]>(5);
    const [errors, setErrors] = useState<
        Partial<Record<'name' | 'url', string>>
    >({});
    const [busy, setBusy] = useState(false);
    const { fast_checks: fast } = useUsage();
    const oneMinuteFull = fast.used >= fast.limit;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const next: typeof errors = {};

        if (!name.trim()) {
            next.name = 'Enter a name.';
        }

        if (
            !/^https?:\/\/\S+\.\S+/.test(target.trim()) &&
            !looksPrivate(target.trim())
        ) {
            next.url = 'Enter a full URL, like https://example.com.';
        } else if (looksPrivate(target.trim())) {
            next.url = "Private or local addresses can't be monitored.";
        }

        setErrors(next);

        if (Object.keys(next).length > 0) {
            return;
        }

        setBusy(true);
        api<{ data: { id: string } }>('POST', 'projects', {
            source: 'url',
            name: name.trim(),
            url: target.trim(),
            interval_minutes: interval,
        })
            .then((res) => {
                toast.success(
                    `${name.trim()} added. Waiting for the first check.`,
                );
                router.visit(`/projects/${res.data.id}`);
            })
            .catch((err: unknown) => {
                if (isApiError(err) && err.status === 401) {
                    router.visit('/login');

                    return;
                }

                if (isApiError(err) && err.status === 422 && err.code) {
                    // project_limit / fast_check_limit from WorkspaceLimits
                    toast.error(err.message);

                    return;
                }

                if (isApiError(err) && err.status === 422) {
                    setErrors({
                        name: err.errors.name?.[0],
                        url: err.errors.url?.[0],
                    });

                    return;
                }

                toast.error('Could not add the project. Try again.');
            })
            .finally(() => setBusy(false));
    };

    return (
        <div className="mx-auto max-w-[640px] pt-4 md:pt-8">
            <h1 className="text-h3 font-bold">Add a project</h1>
            <p className="mt-1.5 text-body text-text-muted">
                Deploy a repository or watch a website you already run.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <SourceCard
                    href="/projects/new?source=github"
                    icon="github"
                    title="Import from GitHub"
                    body="Deploy a public repo to Vercel."
                    selected={false}
                />
                <SourceCard
                    href="/projects/new?source=url"
                    icon="system"
                    title="Monitor a URL"
                    body="Watch any website. No deploy."
                    selected
                />
            </div>

            <form
                onSubmit={submit}
                noValidate
                className="mt-6 rounded-card border border-line bg-surface p-6"
            >
                <Field label="Name" error={errors.name}>
                    {(id, invalid) => (
                        <input
                            id={id}
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                setErrors((x) => ({ ...x, name: undefined }));
                            }}
                            placeholder="Kampus website"
                            aria-invalid={invalid}
                            className={inputClass(invalid)}
                        />
                    )}
                </Field>

                <Field label="URL" error={errors.url} className="mt-5">
                    {(id, invalid) => (
                        <input
                            id={id}
                            type="url"
                            inputMode="url"
                            value={target}
                            onChange={(e) => {
                                setTarget(e.target.value);
                                setErrors((x) => ({ ...x, url: undefined }));
                            }}
                            placeholder="https://kampus.example.ac.id"
                            aria-invalid={invalid}
                            className={inputClass(invalid)}
                        />
                    )}
                </Field>

                <fieldset className="mt-5">
                    <legend className="text-caption font-medium text-text-body">
                        Check every
                    </legend>
                    <div
                        role="radiogroup"
                        className="mt-2 flex flex-wrap gap-2"
                    >
                        {INTERVALS.map((m) => (
                            <button
                                key={m}
                                type="button"
                                role="radio"
                                aria-checked={interval === m}
                                disabled={m === 1 && oneMinuteFull}
                                onClick={() => setInterval(m)}
                                className={cn(
                                    'inline-flex h-9 items-center gap-2 rounded-control border px-3 text-small font-semibold disabled:opacity-40',
                                    interval === m
                                        ? 'border-brand bg-brand text-brand-fg'
                                        : 'border-line-strong bg-surface hover:bg-surface-muted',
                                )}
                            >
                                {m} min
                                {m === 1 && (
                                    <span
                                        className={cn(
                                            'text-caption font-normal',
                                            interval === m
                                                ? 'text-brand-fg/80'
                                                : 'text-text-muted',
                                        )}
                                    >
                                        Limited
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                    <p className="mt-2 text-caption text-text-muted">
                        1-minute checks work for {fast.limit} project at a time.
                        Scheduled checks and alerts are not running yet; use
                        Check now on the project page.
                    </p>
                </fieldset>

                <div className="mt-6 flex flex-wrap gap-3">
                    <button
                        type="submit"
                        disabled={busy || disabled}
                        className="inline-flex h-10 items-center gap-2 rounded-control bg-brand px-4 text-body font-semibold text-brand-fg hover:opacity-90 disabled:opacity-60"
                    >
                        {busy && (
                            <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                        )}
                        {busy ? 'Checking URL…' : 'Start monitoring'}
                    </button>
                    <Link
                        href="/projects"
                        className="inline-flex h-10 items-center rounded-control border border-line-strong bg-surface px-4 text-body font-semibold hover:bg-surface-muted"
                    >
                        Cancel
                    </Link>
                </div>
            </form>
        </div>
    );
}

function inputClass(invalid: boolean) {
    return cn(
        'mt-2 h-10 w-full rounded-field border bg-surface px-3 text-body text-text-strong placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none',
        invalid ? 'border-danger' : 'border-line-strong',
    );
}

function Field({
    label,
    error,
    className,
    children,
}: {
    label: string;
    error?: string;
    className?: string;
    children: (id: string, invalid: boolean) => React.ReactNode;
}) {
    const id = `f-${label.toLowerCase()}`;

    return (
        <div className={className}>
            <label
                htmlFor={id}
                className="text-caption font-medium text-text-body"
            >
                {label}
            </label>
            {children(id, !!error)}
            {error && (
                <p
                    role="alert"
                    className="mt-2 flex items-center gap-1.5 text-caption text-danger"
                >
                    <Icon name="warn" size={13} />
                    {error}
                </p>
            )}
        </div>
    );
}

function SourceCard({
    href,
    icon,
    title,
    body,
    selected,
}: {
    href: string;
    icon: 'github' | 'system';
    title: string;
    body: string;
    selected: boolean;
}) {
    return (
        <Link
            href={href}
            aria-current={selected ? 'true' : undefined}
            className={cn(
                'flex items-start gap-3 rounded-card bg-surface p-4 transition-colors',
                selected
                    ? 'border-2 border-brand p-[15px]'
                    : 'border border-line hover:border-line-strong',
            )}
        >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-surface-muted">
                <Icon name={icon} size={18} />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold">{title}</span>
                <span className="mt-0.5 block text-caption text-text-muted">
                    {body}
                </span>
            </span>
            <span
                className={cn(
                    'mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border',
                    selected ? 'border-brand' : 'border-line-strong',
                )}
            >
                {selected && <span className="size-2 rounded-full bg-brand" />}
            </span>
        </Link>
    );
}

/* ---------- W11f ---------- */

function ImportFromGithub({
    disabled,
    repos,
    connected,
}: {
    disabled: boolean;
    repos: Repo[];
    connected: boolean;
}) {
    const [query, setQuery] = useState('');
    const [importing, setImporting] = useState<string | null>(null);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();

        return repos.filter(
            (r) =>
                !q ||
                r.name.includes(q) ||
                r.language.toLowerCase().includes(q),
        );
    }, [query, repos]);

    const importRepo = (r: Repo) => {
        setImporting(r.name);
        api<{ data: { id: string } }>('POST', 'projects', {
            source: 'github',
            name: r.name,
            repo: `${r.owner}/${r.name}`,
            branch: r.default_branch,
            environment: 'production',
        })
            .then((res) => {
                toast.success(
                    `${r.name} imported. Press Deploy when you are ready.`,
                );
                router.visit(`/projects/${res.data.id}/deployments`);
            })
            .catch((err: unknown) => {
                if (isApiError(err) && err.status === 401) {
                    router.visit('/login');

                    return;
                }

                toast.error(
                    isApiError(err) && (err.status === 403 || !!err.code)
                        ? err.message
                        : `Could not import ${r.name}. Try again.`,
                );
            })
            .finally(() => setImporting(null));
    };

    return (
        <div className="grid gap-7 lg:grid-cols-[minmax(0,680px)_1fr]">
            <div>
                <h1 className="text-h4 font-bold">Import from GitHub</h1>
                <p className="mt-2 max-w-[640px] text-body text-text-body">
                    Pick a public repo. Venn detects the build command, and you
                    can change it before the first deploy. JavaScript and static
                    sites only.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                    <span className="inline-flex h-10 items-center gap-2 rounded-field border border-line-strong bg-surface px-3 text-small font-semibold">
                        <Icon name="github" size={16} />
                        {repos[0]?.owner ?? 'GitHub'}
                    </span>
                    <label className="relative min-w-0 flex-1">
                        <span className="sr-only">Search repositories</span>
                        <Icon
                            name="search"
                            size={16}
                            className="absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted"
                        />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search repositories"
                            className="h-10 w-full rounded-field border border-line-strong bg-surface pr-3 pl-10 text-body placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none"
                        />
                    </label>
                </div>

                <ul className="mt-4 overflow-hidden rounded-card border border-line bg-surface">
                    {!connected && (
                        <li className="flex flex-col items-center gap-3 px-5 py-8 text-center text-body text-text-muted">
                            Connect GitHub to see your public repositories.
                            <a
                                href="/auth/github/redirect"
                                className="inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90"
                            >
                                Connect GitHub
                            </a>
                        </li>
                    )}
                    {connected && shown.length === 0 && (
                        <li className="px-5 py-8 text-center text-body text-text-muted">
                            {query
                                ? `No repositories match “${query}”.`
                                : 'No public repositories found on your GitHub account.'}
                        </li>
                    )}
                    {shown.map((r) => (
                        <li
                            key={r.name}
                            className="flex items-center justify-between gap-4 border-t border-line px-[19px] py-3 first:border-t-0"
                        >
                            <span className="min-w-0">
                                <span className="block truncate text-body">
                                    <span className="text-text-muted">
                                        {r.owner} /{' '}
                                    </span>
                                    <span className="font-semibold">
                                        {r.name}
                                    </span>
                                </span>
                                <span className="block text-caption text-text-muted">
                                    {r.language} · updated {ago(r.updated_at)}
                                </span>
                            </span>
                            {r.imported ? (
                                <span className="rounded-control bg-surface-muted px-2 py-[3px] text-caption font-semibold text-text-body">
                                    On Venn
                                </span>
                            ) : !r.supported ? (
                                <span
                                    title="Venn deploys JavaScript and static sites only."
                                    className="rounded-control bg-surface-muted px-2 py-[3px] text-caption font-semibold text-text-muted"
                                >
                                    Not supported
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    disabled={disabled || importing !== null}
                                    onClick={() => importRepo(r)}
                                    className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted disabled:opacity-50"
                                >
                                    {importing === r.name
                                        ? 'Importing…'
                                        : 'Import'}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>

                <p className="mt-4 text-small text-text-muted">
                    Missing a repo? Only public repos show up.{' '}
                    <a
                        href="https://github.com/new"
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-success underline"
                    >
                        Make a repo public on GitHub
                    </a>
                </p>
            </div>

            <aside className="h-fit rounded-card border border-line bg-surface p-[19px] lg:mt-[82px]">
                <h2 className="text-body font-semibold">Other ways to start</h2>
                <h3 className="mt-5 text-small font-semibold">
                    Just watch a website
                </h3>
                <p className="mt-1.5 text-small text-text-muted">
                    Already hosted somewhere else? Venn can check it every few
                    minutes and alert you when it goes down.
                </p>
                <Link
                    href="/projects/new?source=url"
                    className="mt-3 inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                >
                    Monitor a URL
                </Link>
                <div className="my-5 h-px bg-line" />
                <h3 className="text-small font-semibold">From the terminal</h3>
                <pre className="mt-3 rounded-field bg-surface-subtle px-3 py-3 font-mono text-small leading-7 text-text-body">
                    venn link{'\n'}venn deploy
                </pre>
            </aside>
        </div>
    );
}
