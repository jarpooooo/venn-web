import { Icon } from '@/components/venn/icon';
import type { IconName } from '@/lib/icon-map';
import { cn } from '@/lib/utils';

/** Full-width notice above page content (W11h limit, W11i verify email). */
export function Banner({
    icon,
    title,
    children,
    actions,
    className,
}: {
    icon: IconName;
    title: string;
    children?: React.ReactNode;
    actions?: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            role="status"
            className={cn(
                'venn-page mb-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card bg-surface-muted px-4 py-3 sm:px-[17px]',
                className,
            )}
        >
            <Icon
                name={icon}
                size={16}
                className="mt-0.5 shrink-0 self-start"
            />
            <div className="min-w-0 flex-1 basis-[220px]">
                <p className="text-body font-semibold">{title}</p>
                {children && (
                    <p className="mt-0.5 text-small text-text-muted">
                        {children}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
            )}
        </div>
    );
}

export const bannerPrimary =
    'inline-flex h-8 items-center rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-60';
export const bannerSecondary =
    'inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold text-text-strong hover:bg-surface-muted disabled:opacity-60';
