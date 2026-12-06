import { useEffect, useState } from 'react';

/** Counts from 0 to `target` once. Reduced motion shows the final number. */
export function useCountUp(target: number, ms = 900): number {
    const [value, setValue] = useState(target);

    useEffect(() => {
        if (
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            !Number.isFinite(target)
        ) {
            setValue(target);

            return;
        }

        let frame = 0;
        const start = performance.now();
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / ms);
            setValue(target * (1 - Math.pow(1 - t, 3)));

            if (t < 1) {
                frame = requestAnimationFrame(tick);
            }
        };
        frame = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(frame);
    }, [target, ms]);

    return value;
}
