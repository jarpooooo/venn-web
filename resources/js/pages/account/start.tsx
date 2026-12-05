import { Head, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { ChoiceCard, PrimaryButton } from '@/components/venn/form';
import OnboardingLayout from '@/layouts/venn/onboarding-layout';

type Choice = 'github' | 'url';

/** W10 Start: pick the first project. Opens the real "add project" flow. */
export default function Start() {
    const [choice, setChoice] = useState<Choice>('url');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        router.visit(`/projects/new?source=${choice}`);
    };

    return (
        <OnboardingLayout
            step={2}
            title="Add your first project"
            description="Deploy a repo or watch a website you already run. You can add more later."
        >
            <Head title="Start" />
            <form onSubmit={submit}>
                <fieldset>
                    <legend className="sr-only">First project</legend>
                    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                        <ChoiceCard
                            name="start"
                            value="github"
                            icon="github"
                            title="Import from GitHub"
                            text="Deploy a public JavaScript or static repo to Vercel. Needs a verified email."
                            selected={choice === 'github'}
                            onSelect={() => setChoice('github')}
                        />
                        <ChoiceCard
                            name="start"
                            value="url"
                            icon="activity"
                            title="Monitor a URL"
                            text="Check any website every few minutes and get an alert when it goes down."
                            selected={choice === 'url'}
                            onSelect={() => setChoice('url')}
                        />
                    </div>
                </fieldset>
                <PrimaryButton type="submit" className="mt-7 h-11">
                    Continue
                </PrimaryButton>
                <button
                    type="button"
                    onClick={() => router.visit('/projects')}
                    className="mt-4 w-full text-center text-small font-semibold text-text-muted hover:text-text-strong"
                >
                    Skip for now
                </button>
            </form>
        </OnboardingLayout>
    );
}
