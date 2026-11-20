import { Icon } from '@/components/venn/icon';
import { useClipboard } from '@/hooks/use-clipboard';
import { cn } from '@/lib/utils';

/** Kotak perintah terminal ($ ...) dengan tombol copy. */
export function CommandBox({
    command,
    className,
}: {
    command: string;
    className?: string;
}) {
    const [copiedText, copy] = useClipboard();
    const copied = copiedText === command;

    return (
        <div
            className={cn(
                'flex h-11 w-full items-center gap-2 rounded-field border border-line bg-surface-subtle pr-2 pl-3.5 font-mono text-small',
                className,
            )}
        >
            <span className="text-text-muted">$</span>
            <span className="flex-1 truncate text-text-strong">{command}</span>
            <button
                type="button"
                onClick={() => void copy(command)}
                aria-label={copied ? 'Copied' : 'Copy command'}
                className="inline-flex size-7 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted hover:text-text-strong"
            >
                <Icon name={copied ? 'check' : 'copy'} size={16} />
            </button>
        </div>
    );
}
