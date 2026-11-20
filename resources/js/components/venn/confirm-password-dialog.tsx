import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

/**
 * "Confirm your password" (W23d change email). Same look as the W23b dialog.
 * `onConfirm` resolves when the server accepted the password.
 */
export function ConfirmPasswordDialog({
    open,
    onOpenChange,
    body,
    action,
    onConfirm,
    error,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    body: React.ReactNode;
    action: string;
    onConfirm: (password: string) => Promise<unknown> | void;
    error?: string;
}) {
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);

    const close = (v: boolean) => {
        if (!busy) {
            onOpenChange(v);
            setPassword('');
        }
    };

    const submit = async () => {
        if (!password || busy) {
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
                <DialogTitle className="text-h4 font-bold">
                    Confirm your password
                </DialogTitle>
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
                        htmlFor="current-password"
                        className="mt-4 block text-caption font-medium text-text-body"
                    >
                        Your password
                    </label>
                    <input
                        id="current-password"
                        type="password"
                        autoFocus
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-invalid={!!error}
                        className="mt-2 h-10 w-full rounded-field border border-line-strong bg-surface px-3 text-body focus:ring-2 focus:ring-ring focus:outline-none"
                    />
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
                                disabled={!password || busy}
                                className="inline-flex h-8 items-center gap-2 rounded-control bg-brand px-3 text-small font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40"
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
