import { Head, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { ChoiceCard, PrimaryButton } from '@/components/venn/form';
import OnboardingLayout from '@/layouts/venn/onboarding-layout';

/** W10 Start. Tujuan dashboard dibuat di Fase 4. */
export default function Start() {
    const [choice, setChoice] = useState<'dashboard' | 'project'>('dashboard');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        router.visit(
            choice === 'dashboard' ? '/projects' : '/projects?empty=1',
        );
    };

    return (
        <OnboardingLayout
            step={2}
            title="Where do you want to start?"
            description="Your account is ready."
        >
            <Head title="Start" />
            <form onSubmit={submit}>
                <fieldset>
                    <legend className="sr-only">Starting point</legend>
                    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                        <ChoiceCard
                            name="start"
                            value="dashboard"
                            icon="activity"
                            title="Open dashboard"
                            text="See your projects, deploys and monitoring."
                            selected={choice === 'dashboard'}
                            onSelect={() => setChoice('dashboard')}
                        />
                        <ChoiceCard
                            name="start"
                            value="project"
                            icon="folderPlus"
                            title="Set up a project"
                            text="Import from GitHub or link a project from the desktop app."
                            selected={choice === 'project'}
                            onSelect={() => setChoice('project')}
                        />
                    </div>
                </fieldset>
                <PrimaryButton type="submit" className="mt-7 h-11">
                    Continue
                </PrimaryButton>
            </form>
        </OnboardingLayout>
    );
}
