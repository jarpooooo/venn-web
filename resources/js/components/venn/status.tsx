import type { ProjectStatus } from '@/data/types';
import { cn } from '@/lib/utils';

const label: Record<ProjectStatus, string> = {
    live: 'Live',
    alert: 'Alert',
    building: 'Building',
    failed: 'Failed',
};

const dot: Record<ProjectStatus, string> = {
    live: 'bg-success',
    alert: 'bg-danger',
    building: 'bg-text-muted',
    failed: 'bg-danger',
};

/** Titik status + label (W11: "● Live", "● Alert"). */
export function StatusDot({
    status,
    className,
}: {
    status: ProjectStatus;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-caption font-medium text-text-body',
                className,
            )}
        >
            <span
                className={cn(
                    'size-[7px] rounded-full',
                    dot[status],
                    status === 'building' && 'animate-pulse',
                )}
            />
            {label[status]}
        </span>
    );
}

/** Garis kecil error rate 24 jam. `points` 0..1. */
export function Sparkline({
    points,
    tone,
    width = 70,
    height = 18,
}: {
    points: number[];
    tone: 'success' | 'danger';
    width?: number;
    height?: number;
}) {
    const step = width / (points.length - 1);
    const d = points
        .map((p, i) => {
            const x = +(i * step).toFixed(1);
            const y = +(height - 1 - p * (height - 2)).toFixed(1);

            return `${i === 0 ? 'M' : 'L'}${x} ${y}`;
        })
        .join(' ');

    return (
        <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden
            className={tone === 'danger' ? 'text-danger' : 'text-success'}
        >
            <path
                d={d}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
