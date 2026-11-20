import { Link } from '@inertiajs/react';
import { useId } from 'react';
import { Icon } from '@/components/venn/icon';
import type { IconName } from '@/lib/icon-map';
import { cn } from '@/lib/utils';

/** Input berlabel untuk halaman akun (W06-W09). */
export function TextField({
    label,
    hint,
    error,
    aside,
    trailing,
    below,
    className,
    ...input
}: React.InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    hint?: React.ReactNode;
    /** true = kotak merah tanpa pesan; string = kotak merah + pesan */
    error?: string | boolean;
    aside?: React.ReactNode;
    /** Inside the field on the right, e.g. a Show button (W06d). */
    trailing?: React.ReactNode;
    /** Between the field and the message, e.g. a strength meter (W06d). */
    below?: React.ReactNode;
}) {
    const id = useId();
    const msg = typeof error === 'string' ? error : undefined;

    return (
        <div className={className}>
            <div className="flex items-center justify-between">
                <label
                    htmlFor={id}
                    className="text-caption font-medium text-text-body"
                >
                    {label}
                </label>
                {aside}
            </div>
            <div className="relative mt-2">
                <input
                    id={id}
                    aria-invalid={!!error}
                    aria-describedby={
                        msg ? `${id}-err` : hint ? `${id}-hint` : undefined
                    }
                    {...input}
                    className={cn(
                        'h-10 w-full rounded-field border bg-surface px-3.5 text-body text-text-strong placeholder:text-text-muted focus:ring-2 focus:ring-ring focus:outline-none',
                        error ? 'border-danger' : 'border-line-strong',
                        trailing && 'pr-16',
                    )}
                />
                {trailing && (
                    <div className="absolute inset-y-0 right-3.5 flex items-center">
                        {trailing}
                    </div>
                )}
            </div>
            {below}
            {msg ? (
                <p id={`${id}-err`} className="mt-2 text-caption text-danger">
                    {msg}
                </p>
            ) : hint ? (
                <p
                    id={`${id}-hint`}
                    className="mt-2 text-caption text-text-muted"
                >
                    {hint}
                </p>
            ) : null}
        </div>
    );
}

export function PrimaryButton({
    className,
    loading,
    children,
    ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
    return (
        <button
            {...props}
            disabled={loading || props.disabled}
            className={cn(
                'inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-brand text-body font-semibold text-brand-fg transition-opacity hover:opacity-90 disabled:opacity-60',
                className,
            )}
        >
            {loading && (
                <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
            )}
            {children}
        </button>
    );
}

export function GithubButton({
    children,
    onClick,
}: {
    children: React.ReactNode;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-control border border-line-strong bg-surface text-body font-semibold text-text-strong hover:bg-surface-muted"
        >
            <Icon name="github" size={18} />
            {children}
        </button>
    );
}

export function OrDivider() {
    return (
        <div className="my-5 flex items-center gap-[22px] text-caption text-text-muted">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
        </div>
    );
}

export function SwitchLine({
    text,
    link,
    href,
}: {
    text: string;
    link: string;
    href: string;
}) {
    return (
        <p className="mt-5 text-center text-small text-text-muted">
            {text}{' '}
            <Link
                href={href}
                className="font-semibold text-text-strong hover:underline"
            >
                {link}
            </Link>
        </p>
    );
}

/** Kartu pilihan dengan radio (W09, W10). */
export function ChoiceCard({
    icon,
    title,
    text,
    selected,
    onSelect,
    name,
    value,
}: {
    icon: IconName;
    title: string;
    text: string;
    selected: boolean;
    onSelect: () => void;
    name: string;
    value: string;
}) {
    return (
        <label
            className={cn(
                'relative flex cursor-pointer flex-col gap-3.5 rounded-frame bg-surface p-5 transition-colors',
                selected
                    ? 'border-2 border-brand p-[19px]'
                    : 'border border-line hover:border-line-strong',
            )}
        >
            <input
                type="radio"
                name={name}
                value={value}
                checked={selected}
                onChange={onSelect}
                className="sr-only"
            />
            <span className="flex items-start justify-between">
                <span className="flex size-10 items-center justify-center rounded-field bg-surface-muted text-text-strong">
                    <Icon name={icon} size={20} />
                </span>
                <span
                    aria-hidden
                    className={cn(
                        'flex size-[18px] items-center justify-center rounded-full',
                        selected
                            ? 'bg-brand'
                            : 'border-[1.5px] border-line-strong',
                    )}
                >
                    {selected && (
                        <span className="size-1.5 rounded-full bg-brand-fg" />
                    )}
                </span>
            </span>
            <span>
                <span className="block text-[16px] font-semibold text-text-strong">
                    {title}
                </span>
                <span className="mt-1 block text-small text-text-muted">
                    {text}
                </span>
            </span>
        </label>
    );
}
