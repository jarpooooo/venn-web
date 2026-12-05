import { router } from '@inertiajs/react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { Icon } from '@/components/venn/icon';
import { api, isApiError } from '@/lib/api';

/**
 * W16b Roll back. Queues a redeploy of the older, live deployment
 * (POST /api/v1/deployments/{target}/rollback). It counts as a deploy.
 * Enter confirms, Esc cancels.
 */
export function RollbackDialog({
    open,
    onOpenChange,
    project,
    projectId,
    targetId,
    from,
    to,
    environment = 'Production',
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    project: string;
    projectId: string;
    /** Deployment to go back to (must be one that went live). */
    targetId: string;
    from: string;
    to: string;
    environment?: string;
}) {
    const [busy, setBusy] = useState(false);

    const confirm = () => {
        if (busy) {
            return;
        }

        setBusy(true);
        api('POST', `deployments/${targetId}/rollback`)
            .then(() => {
                onOpenChange(false);
                toast.success(`Roll back to ${to} is queued`);
                router.visit(`/projects/${projectId}/deployments`);
            })
            .catch((e: unknown) =>
                toast.error(
                    isApiError(e)
                        ? e.message
                        : 'Could not roll back. Try again.',
                ),
            )
            .finally(() => setBusy(false));
    };

    return (
        <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
            <DialogContent
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        confirm();
                    }
                }}
                className="max-w-[400px] gap-0 overflow-hidden rounded-card border-line bg-surface p-0 sm:max-w-[400px] [&>button:last-child]:hidden"
            >
                <div className="px-5 pt-5 pb-4">
                    <DialogTitle className="text-[17px] font-semibold text-text-strong">
                        Roll back {project}?
                    </DialogTitle>
                    <DialogDescription className="mt-2.5 text-small leading-5 text-text-body">
                        Venn queues a redeploy of {to} to {environment}. It
                        counts as one of today&apos;s deploys. {from} stays in
                        history.
                    </DialogDescription>
                    <div className="mt-4 flex h-[34px] items-center gap-3 rounded-field bg-surface-muted px-3.5 text-small">
                        <span className="font-semibold">{from}</span>
                        <Icon
                            name="arrowR"
                            size={14}
                            className="text-text-muted"
                        />
                        <span className="font-semibold">{to}</span>
                        <span className="ml-auto text-caption text-text-muted">
                            {environment}
                        </span>
                    </div>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5">
                    <span className="hidden text-caption text-text-muted sm:inline">
                        Enter confirms · Esc cancels
                    </span>
                    <div className="ml-auto flex gap-2">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => onOpenChange(false)}
                            className="inline-flex h-[30px] items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold whitespace-nowrap hover:bg-surface-muted disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            autoFocus
                            onClick={confirm}
                            disabled={busy}
                            className="inline-flex h-[30px] items-center gap-2 rounded-control bg-brand px-3 text-small font-semibold whitespace-nowrap text-brand-fg hover:opacity-90 disabled:opacity-80"
                        >
                            {busy ? (
                                <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
                            ) : (
                                <Icon name="rollback" size={14} />
                            )}
                            {busy ? 'Queuing…' : 'Roll back'}
                        </button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
