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
            aria-label="Toggle dark mode"
            className={cn(
                'inline-flex size-9 items-center justify-center rounded-field text-text-body transition-colors hover:bg-surface-muted hover:text-text-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                className,
            )}
        >
            {/* The html.dark class is set before React loads, so CSS picks the icon and server and client markup match. */}
            <Icon name="moon" size={18} className="dark:hidden" />
            <Icon name="sun" size={18} className="hidden dark:block" />
        </button>
    );
}
