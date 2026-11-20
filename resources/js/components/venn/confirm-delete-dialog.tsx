import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

/**
 * "Type X to confirm" delete dialog (W23b account, W24b project).
 * `onConfirm` may return a promise; the dialog stays busy until it settles.
 */
export function ConfirmDeleteDialog({
    open,
    onOpenChange,
    title,
    body,
    confirmText,
    action,
    onConfirm,
    error,
    withPassword = false,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    title: string;
    body: React.ReactNode;
    /** What the user must type, e.g. the project name or email. */
    confirmText: string;
    action: string;
    /** Receives the password when `withPassword` is set (W23c). */
    onConfirm: (password: string) => Promise<unknown> | void;
    error?: string;
    /** Also ask for the current password (account deletion). */
    withPassword?: boolean;
}) {
    const [typed, setTyped] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const ok =
        typed.trim().toLowerCase() === confirmText.toLowerCase() &&
        (!withPassword || password.length > 0);

    const close = (v: boolean) => {
        if (!busy) {
            onOpenChange(v);
            setTyped('');
            setPassword('');
        }
    };

    const submit = async () => {
        if (!ok || busy) {
            return;
        }

        setBusy(true);

        try {
            await onConfirm(password);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="max-w-[440px] gap-0 p-[17px]">
                <DialogTitle className="text-h4 font-bold">{title}</DialogTitle>
                <DialogDescription className="mt-3 text-small text-text-body">
                    {body}
                </DialogDescription>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        void submit();
                    }}
                >
                    <label
                        htmlFor="confirm-delete"
                        className="mt-4 block text-caption font-medium text-text-body"
                    >
                        Type {confirmText} to confirm
                    </label>
                    <input
                        id="confirm-delete"
                        autoFocus
                        autoComplete="off"
                        spellCheck={false}
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        className="mt-2 h-10 w-full rounded-field border border-line-strong bg-surface px-3 text-body focus:ring-2 focus:ring-ring focus:outline-none"
                    />
                    {withPassword && (
                        <>
                            <label
                                htmlFor="confirm-password"
                                className="mt-4 block text-caption font-medium text-text-body"
                            >
                                Your password
                            </label>
                            <input
                                id="confirm-password"
                                type="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                aria-invalid={!!error}
                                className="mt-2 h-10 w-full rounded-field border border-line-strong bg-surface px-3 text-body focus:ring-2 focus:ring-ring focus:outline-none"
                            />
                        </>
                    )}
                    {error && (
                        <p
                            role="alert"
                            className="mt-2 text-caption text-danger"
                        >
                            {error}
                        </p>
                    )}
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                        <span className="text-caption text-text-muted">
                            Esc cancels
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => close(false)}
                                className="inline-flex h-8 items-center rounded-control border border-line-strong bg-surface px-3 text-small font-semibold hover:bg-surface-muted"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={!ok || busy}
                                className="inline-flex h-8 items-center gap-2 rounded-control bg-danger px-3 text-small font-semibold text-white hover:opacity-90 disabled:opacity-40"
                            >
                                {busy && (
                                    <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
                                )}
                                {action}
                            </button>
                        </div>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
