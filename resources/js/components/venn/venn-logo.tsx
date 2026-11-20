import { cn } from '@/lib/utils';

/**
 * Logo Venn (lockup dari Figma, public/brand). Hanya dipakai di Sign in/Sign up,
 * sidebar dashboard, dan nav/footer website seperti di desain W01.
 */
export function VennLogo({
    height = 28,
    className,
}: {
    height?: number;
    className?: string;
}) {
    return (
        <span className={cn('inline-flex', className)} style={{ height }}>
            <img
                src="/img/Untitled/logo-combination-1.svg"
                alt="Venn"
                className="h-full w-auto dark:hidden"
            />
            <img
                src="/brand/venn-lockup-dark.svg"
                alt="Venn"
                className="hidden h-full w-auto dark:block"
            />
        </span>
    );
}
