import type { DeploymentStatus, ProjectState } from '@/types/console';
import { cn } from '@/lib/utils';

type Tone = 'live' | 'slow' | 'down' | 'idle';

const tone: Record<Tone, { chip: string; dot: string }> = {
    live: { chip: 'bg-tag-new-bg text-tag-new-fg', dot: 'bg-success' },
    slow: {
        chip: 'bg-tag-improved-bg text-tag-improved-fg',
        dot: 'bg-uptime-degraded',
    },
    down: { chip: 'bg-tag-fixed-bg text-tag-fixed-fg', dot: 'bg-danger' },
    idle: { chip: 'bg-chip-neutral text-text-body', dot: 'bg-text-muted' },
};

const stateMap: Record<ProjectState, [string, Tone, boolean]> = {
    pending: ['First check pending', 'idle', true],
    paused: ['Paused', 'idle', false],
    suspended: ['Suspended', 'down', false],
    never_deployed: ['Not deployed yet', 'idle', false],
    healthy: ['Live', 'live', false],
    degraded: ['Slow', 'slow', false],
    down: ['Down', 'down', false],
    building: ['Building', 'idle', true],
};

const deployMap: Record<DeploymentStatus, [string, Tone, boolean]> = {
    queued: ['In queue', 'idle', true],
    building: ['Building', 'idle', true],
    ready: ['Live', 'live', false],
    failed: ['Failed', 'down', false],
    rolled_back: ['Rolled back', 'idle', false],
};

function Chip({
    label,
    t,
    busy,
    className,
}: {
    label: string;
    t: Tone;
    busy: boolean;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-medium whitespace-nowrap',
                tone[t].chip,
                className,
            )}
        >
            <span
                aria-hidden
                className={cn(
                    'size-1.5 rounded-full',
                    tone[t].dot,
                    busy && 'venn-pulse',
                )}
            />
            {label}
        </span>
    );
}

/** Real project state (ProjectResource.state): chip with label. */
export function ProjectStateDot({
    state,
    className,
}: {
    state: ProjectState;
    className?: string;
}) {
    const [label, t, busy] = stateMap[state];

    return <Chip label={label} t={t} busy={busy} className={className} />;
}

/** Deployment status from the database (DeploymentResource.status). */
export function DeployStatus({ status }: { status: DeploymentStatus }) {
    const [label, t, busy] = deployMap[status];

    return <Chip label={label} t={t} busy={busy} />;
}
