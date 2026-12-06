import { useEffect } from 'react';
import { toast } from 'sonner';

const messages: Record<string, string> = {
    unavailable: "GitHub sign-in isn't set up on this server yet.",
    failed: "GitHub sign-in didn't work. Try again or use your email.",
    taken: 'That GitHub account already belongs to another Venn account.',
};

/** Shows the result of the GitHub redirect (?github=failed) once, then cleans the URL. */
export function useGithubNotice(): void {
    useEffect(() => {
        const url = new URL(window.location.href);
        const reason = url.searchParams.get('github');

        if (!reason || !messages[reason]) {
            return;
        }

        toast.error(messages[reason]);
        url.searchParams.delete('github');
        window.history.replaceState(window.history.state, '', url);
    }, []);
}
