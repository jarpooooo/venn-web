import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Fades a block in once when it scrolls into view. Without JavaScript, or when
 * the block is already on screen at mount, it simply stays visible.
 */
export function Reveal({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [state, setState] = useState<'idle' | 'hidden' | 'shown'>('idle');

    useEffect(() => {
        const el = ref.current;

        if (
            !el ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            !('IntersectionObserver' in window)
        ) {
            return;
        }

        if (el.getBoundingClientRect().top < window.innerHeight * 0.9) {
            return;
        }

        setState('hidden');
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setState('shown');
                    io.disconnect();
                }
            },
            { rootMargin: '0px 0px -12% 0px' },
        );
        io.observe(el);

        return () => io.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            data-reveal={state}
            className={cn('venn-reveal', className)}
        >
            {children}
        </div>
    );
}
