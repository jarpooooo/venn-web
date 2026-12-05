/**
 * MOCK: sample series for W14b Metrics only. The page labels them as sample.
 * TODO(real): Vercel request logs.
 */

/** Smooth-ish noise around `base`, optional jump after `jumpAt`. */
function series(
    n: number,
    base: number,
    wobble: number,
    jumpAt?: number,
    jumpTo?: number,
) {
    return Array.from({ length: n }, (_, i) => {
        const v = jumpAt !== undefined && i >= jumpAt ? (jumpTo ?? base) : base;

        return Math.max(0, Math.min(1, v + Math.sin(i * 1.7) * wobble));
    });
}

export const METRIC_POINTS = 36;

export const metricRanges = ['1h', '6h', '24h', '7d'] as const;
export type MetricRange = (typeof metricRanges)[number];

export const xLabelsFor: Record<MetricRange, string[]> = {
    '1h': ['1h ago', '40 min ago', '20 min ago', 'Now'],
    '6h': ['6h ago', '4h ago', '2h ago', 'Now'],
    '24h': ['24h ago', '16h ago', '8h ago', 'Now'],
    '7d': ['7d ago', '5d ago', '2d ago', 'Now'],
};

export const metrics = {
    healthy: {
        requests: {
            value: '380/min',
            note: '-1% vs previous 6h',
            points: series(METRIC_POINTS, 0.45, 0.05),
        },
        errorRate: {
            value: '0.2%',
            note: 'below the 4% alert',
            points: series(METRIC_POINTS, 0.06, 0.02),
            threshold: 0.72,
        },
        p95: {
            value: '280 ms',
            note: 'steady',
            points: series(METRIC_POINTS, 0.3, 0.03),
        },
        memory: {
            value: '148 MB',
            note: 'of 512 MB limit',
            points: series(METRIC_POINTS, 0.3, 0.02),
        },
    },
};
