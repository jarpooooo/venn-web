import { Link } from '@inertiajs/react';
import { Seo } from '@/components/venn/seo';
import { useState, type FormEvent } from 'react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Icon } from '@/components/venn/icon';
import { channels, facts, faqs, topics } from '@/data/contact';
import { cn } from '@/lib/utils';

const container = 'mx-auto w-full max-w-site px-4 md:px-6 xl:px-0';
const field =
    'w-full rounded-card border bg-surface px-3.5 text-nav text-text-strong placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none';

export default function Contact() {
    return (
        <>
            <Seo
                title="Contact"
                description="Ask a question, report a problem or share feedback with the Venn team."
            />
            <div className="overflow-x-clip">
                <section className="relative">
                    <img
                        src="/img/Untitled/logo-1.svg"
                        alt=""
                        aria-hidden
                        className="pointer-events-none absolute top-[24px] left-1/2 hidden h-[270px] w-auto translate-x-[330px] select-none lg:block"
                    />
                    <div
                        className={cn(
                            container,
                            'relative pt-12 lg:pt-[100px]',
                        )}
                    >
                        <h1 className="font-display text-[40px] leading-tight font-bold tracking-[-1.12px] text-text-strong md:text-[56px]">
                            Talk to the Venn team
                        </h1>
                        <p className="mt-3 max-w-[560px] text-lead text-text-muted">
                            Questions about Venn, a bug to report, or using the
                            brand? Pick a channel or send us a message.
                        </p>
                    </div>
                </section>

                <section
                    className={cn(
                        container,
                        'mt-12 grid gap-6 lg:mt-[84px] lg:grid-cols-[520px_1fr] lg:gap-[60px]',
                    )}
                >
                    <ul className="flex flex-col gap-5">
                        {channels.map((c) => (
                            <li key={c.title}>
                                <Link
                                    href={c.href}
                                    className="group flex min-h-[98px] items-center gap-4 rounded-[14px] border border-line bg-surface px-5 py-4 transition-colors hover:border-line-strong"
                                >
                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-card bg-surface-muted text-text-strong">
                                        <Icon name={c.icon} size={24} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-[17px] font-semibold text-text-strong">
                                            {c.title}
                                        </span>
                                        <span className="mt-1 block text-body text-text-muted">
                                            {c.text}
                                        </span>
                                    </span>
                                    <span className="hidden shrink-0 items-center gap-1.5 text-body font-semibold text-success sm:flex">
                                        {c.action}
                                        <Icon
                                            name="chevR"
                                            size={16}
                                            className="transition-transform group-hover:translate-x-0.5"
                                        />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <MessageForm />
                </section>

                <section className={cn(container, 'mt-12')}>
                    <ul className="grid gap-6 border-t border-line pt-11 sm:grid-cols-3">
                        {facts.map((f) => (
                            <li
                                key={f.label}
                                className="flex items-center gap-4"
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-card bg-surface-muted text-text-strong">
                                    <Icon name={f.icon} size={20} />
                                </span>
                                <span>
                                    <span className="block text-small text-text-muted">
                                        {f.label}
                                    </span>
                                    <span className="mt-1 flex items-center gap-2 text-[16px] font-semibold text-text-strong">
                                        {f.value}
                                        {f.live && (
                                            <span className="size-2 rounded-full bg-success" />
                                        )}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <Faq />
            </div>
        </>
    );
}

/* ---------- Form ---------- */

type Errors = Partial<Record<'name' | 'email' | 'message', string>>;

function MessageForm() {
    const [values, setValues] = useState({
        name: '',
        email: '',
        topic: topics[0],
        message: '',
    });
    const [errors, setErrors] = useState<Errors>({});
    const [sent, setSent] = useState(false);

    const set = (key: keyof typeof values, value: string) => {
        setValues((v) => ({ ...v, [key]: value }));
        setErrors((e) => ({ ...e, [key]: undefined }));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const next: Errors = {};

        if (!values.name.trim()) {
            next.name = 'Enter your name.';
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
            next.email = 'Enter a valid email address.';
        }

        if (values.message.trim().length < 10) {
            next.message = 'Write at least 10 characters.';
        }

        setErrors(next);

        if (Object.keys(next).length === 0) {
            setSent(true);
        }
    };

    if (sent) {
        return (
            <div
                role="status"
                className="flex flex-col items-start justify-center rounded-[16px] border border-line bg-surface p-8"
            >
                <span className="flex size-11 items-center justify-center rounded-card bg-tag-new-bg text-tag-new-fg">
                    <Icon name="check" size={22} />
                </span>
                <h2 className="mt-5 text-h3 font-bold text-text-strong">
                    Message sent
                </h2>
                <p className="mt-2 max-w-[440px] text-nav leading-6 text-text-muted">
                    Thanks, {values.name.trim()}. We will reply to{' '}
                    {values.email.trim()} within 2 working days.
                </p>
                <button
                    type="button"
                    onClick={() => {
                        setValues({
                            name: '',
                            email: '',
                            topic: topics[0],
                            message: '',
                        });
                        setSent(false);
                    }}
                    className="mt-6 inline-flex h-11 items-center rounded-card border border-line-strong bg-surface px-5 text-nav font-semibold text-text-strong hover:bg-surface-muted"
                >
                    Send another message
                </button>
            </div>
        );
    }

    const err = (k: keyof Errors) =>
        errors[k] ? (
            <p id={`${k}-error`} className="mt-1.5 text-small text-danger">
                {errors[k]}
            </p>
        ) : null;

    return (
        <form
            onSubmit={submit}
            noValidate
            className="rounded-[16px] border border-line bg-surface p-6 sm:p-8"
        >
            <h2 className="text-h3 font-bold text-text-strong">
                Send a message
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="block">
                    <span className="text-small font-medium text-text-body">
                        Name
                    </span>
                    <input
                        value={values.name}
                        onChange={(e) => set('name', e.target.value)}
                        placeholder="Your name"
                        autoComplete="name"
                        aria-invalid={!!errors.name}
                        aria-describedby={
                            errors.name ? 'name-error' : undefined
                        }
                        className={cn(
                            field,
                            'mt-2 h-[46px]',
                            errors.name
                                ? 'border-danger'
                                : 'border-line-strong',
                        )}
                    />
                    {err('name')}
                </label>
                <label className="block">
                    <span className="text-small font-medium text-text-body">
                        Email
                    </span>
                    <input
                        type="email"
                        value={values.email}
                        onChange={(e) => set('email', e.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        aria-invalid={!!errors.email}
                        aria-describedby={
                            errors.email ? 'email-error' : undefined
                        }
                        className={cn(
                            field,
                            'mt-2 h-[46px]',
                            errors.email
                                ? 'border-danger'
                                : 'border-line-strong',
                        )}
                    />
                    {err('email')}
                </label>
            </div>

            <div className="mt-3">
                <span
                    id="topic-label"
                    className="text-small font-medium text-text-body"
                >
                    Topic
                </span>
                <Select
                    value={values.topic}
                    onValueChange={(v) => set('topic', v)}
                >
                    <SelectTrigger
                        aria-labelledby="topic-label"
                        className="mt-2 h-[46px]! w-full rounded-card border-line-strong bg-surface px-3.5 text-nav text-text-strong dark:bg-surface"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {topics.map((t) => (
                            <SelectItem key={t} value={t}>
                                {t}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <label className="mt-3 block">
                <span className="text-small font-medium text-text-body">
                    Message
                </span>
                <textarea
                    value={values.message}
                    onChange={(e) => set('message', e.target.value)}
                    placeholder="Tell us what you need…"
                    rows={4}
                    aria-invalid={!!errors.message}
                    aria-describedby={
                        errors.message ? 'message-error' : undefined
                    }
                    className={cn(
                        field,
                        'mt-2 min-h-[100px] resize-y py-3',
                        errors.message ? 'border-danger' : 'border-line-strong',
                    )}
                />
                {err('message')}
            </label>

            <button
                type="submit"
                className="mt-5 inline-flex h-11 items-center rounded-card bg-brand px-5 text-nav font-semibold text-brand-fg hover:opacity-90"
            >
                Send message
            </button>
        </form>
    );
}

/* ---------- FAQ ---------- */

function Faq() {
    const [open, setOpen] = useState<number | null>(0);

    return (
        <section className={cn(container, 'pt-[72px] pb-20')}>
            <h2 className="font-display text-[28px] font-bold tracking-[-0.64px] text-text-strong md:text-[32px]">
                Common questions
            </h2>
            <ul className="mt-6 flex flex-col gap-3">
                {faqs.map((f, i) => {
                    const isOpen = open === i;

                    return (
                        <li
                            key={f.q}
                            className="rounded-frame border border-line bg-surface"
                        >
                            <button
                                type="button"
                                onClick={() => setOpen(isOpen ? null : i)}
                                aria-expanded={isOpen}
                                aria-controls={`faq-${i}`}
                                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                            >
                                <span className="text-[17px] font-semibold text-text-strong">
                                    {f.q}
                                </span>
                                <Icon
                                    name={isOpen ? 'min' : 'plus'}
                                    size={20}
                                    className="text-text-strong"
                                />
                            </button>
                            <div
                                id={`faq-${i}`}
                                className={cn(
                                    'grid transition-[grid-template-rows] duration-300',
                                    isOpen
                                        ? 'grid-rows-[1fr]'
                                        : 'grid-rows-[0fr]',
                                )}
                            >
                                <div className="overflow-hidden">
                                    <p className="max-w-[900px] px-6 pb-6 text-nav leading-6 text-text-muted">
                                        {f.a}
                                    </p>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
