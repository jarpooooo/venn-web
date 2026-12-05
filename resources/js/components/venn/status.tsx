import type { DeploymentStatus, ProjectState } from '@/types/console';
import { cn } from '@/lib/utils';

const stateLabel: Record<ProjectState, string> = {
    pending: 'First check pending',
    paused: 'Paused',
    never_deployed: 'Not deployed yet',
    healthy: 'Live',
    degraded: 'Slow',
    down: 'Down',
    building: 'Building',
};

const stateDot: Record<ProjectState, string> = {
    pending: 'bg-text-muted',
    paused: 'bg-line-strong',
    never_deployed: 'bg-line-strong',
    healthy: 'bg-success',
    degraded: 'bg-uptime-degraded',
    down: 'bg-danger',
    building: 'bg-text-muted animate-pulse',
};

/** Real project state (ProjectResource.state): dot + label. */
export function ProjectStateDot({
    state,
    className,
}: {
    state: ProjectState;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-caption font-medium text-text-body',
                className,
            )}
        >
            <span className={cn('size-[7px] rounded-full', stateDot[state])} />
            {stateLabel[state]}
        </span>
    );
}

/** Deployment status from the database (DeploymentResource.status). */
export function DeployStatus({ status }: { status: DeploymentStatus }) {
    const map: Record<DeploymentStatus, [string, string]> = {
        queued: ['In queue', 'bg-text-muted'],
        building: ['Building', 'bg-text-muted animate-pulse'],
        ready: ['Live', 'bg-success'],
        failed: ['Failed', 'bg-danger'],
        rolled_back: ['Rolled back', 'bg-line-strong'],
    };
    const [label, dot] = map[status];

    return (
        <span className="inline-flex items-center gap-1.5 text-caption font-medium text-text-body">
            <span className={cn('size-[7px] rounded-full', dot)} />
            {label}
        </span>
    );
}
