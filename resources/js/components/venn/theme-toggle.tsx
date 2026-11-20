import { Icon } from '@/components/venn/icon';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

/** Tombol ikon: ganti light <-> dark. Memakai hook appearance bawaan starter kit. */
export function ThemeToggle({ className }: { className?: string }) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isDark = resolvedAppearance === 'dark';

    return (
        <button
            type="button"
            onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className={cn(
                'inline-flex size-9 items-center justify-center rounded-field text-text-body transition-colors hover:bg-surface-muted hover:text-text-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                className,
            )}
        >
            <Icon name={isDark ? 'sun' : 'moon'} size={18} />
        </button>
    );
}
