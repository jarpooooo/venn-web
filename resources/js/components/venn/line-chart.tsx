import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * Small metric chart (W14b): one line, optional alert threshold and a dashed
 * marker where a deploy went out. `points` are 0..1 (bottom..top).
 */
export function LineChart({
    points,
    tone = 'success',
    deployAt,
    deployLabel,
    threshold,
    thresholdLabel,
    xLabels,
    className,
}: {
    points: number[];
    tone?: 'success' | 'danger' | 'strong';
    /** Index into `points` where the deploy marker goes. */
    deployAt?: number;
    deployLabel?: string;
    /** 0..1, drawn as a dashed red line. */
    threshold?: number;
    thresholdLabel?: string;
    xLabels: string[];
    className?: string;
}) {
    const id = useId();
    const W = 360;
    const H = 90;
    const step = W / Math.max(1, points.length - 1);
    const y = (v: number) => +(H - 6 - v * (H - 12)).toFixed(1);
    const d = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)} ${y(p)}`)
        .join(' ');
    const stroke = {
        success: 'stroke-success',
        danger: 'stroke-danger',
        strong: 'stroke-text-strong',
    }[tone];

    return (
        <div className={className}>
            <svg
                viewBox={`0 0 ${W} ${H + 14}`}
                preserveAspectRatio="none"
                className="h-[104px] w-full overflow-visible"
                aria-hidden
            >
                {[0.25, 0.5, 0.75].map((g) => (
                    <line
                        key={g}
                        x1="0"
                        x2={W}
                        y1={y(g)}
                        y2={y(g)}
                        className="stroke-line"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                    />
                ))}
                {threshold !== undefined && (
                    <line
                        x1="0"
                        x2={W}
                        y1={y(threshold)}
                        y2={y(threshold)}
                        className="stroke-danger"
                        strokeDasharray="4 3"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                    />
                )}
                {deployAt !== undefined && (
                    <line
                        x1={deployAt * step}
                        x2={deployAt * step}
                        y1="10"
                        y2={H}
                        className="stroke-text-muted"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                    />
                )}
                <path
                    id={id}
                    d={d}
                    fill="none"
                    className={cn(stroke, 'venn-wipe')}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
            <div className="relative -mt-[104px] h-[104px]">
                {deployAt !== undefined && deployLabel && (
                    <span
                        className="absolute top-0 -translate-x-1/2 bg-surface px-1 font-mono text-caption text-text-muted"
                        style={{
                            left: `${(deployAt / Math.max(1, points.length - 1)) * 100}%`,
                        }}
                    >
                        {deployLabel}
                    </span>
                )}
                {threshold !== undefined && thresholdLabel && (
                    <span
                        className="absolute left-0 -translate-y-full text-caption font-medium text-danger"
                        style={{ top: `${(y(threshold) / (H + 14)) * 100}%` }}
                    >
                        {thresholdLabel}
                    </span>
                )}
            </div>
            <div className="mt-1 flex justify-between text-caption text-text-muted">
                {xLabels.map((l) => (
                    <span key={l}>{l}</span>
                ))}
            </div>
        </div>
    );
}
