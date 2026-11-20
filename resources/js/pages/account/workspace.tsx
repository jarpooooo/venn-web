import { Head, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { ChoiceCard, PrimaryButton, TextField } from '@/components/venn/form';
import OnboardingLayout from '@/layouts/venn/onboarding-layout';
import { slugify, writeSession } from '@/lib/mock-auth';

/** W09 Just me + W09b Team. */
export default function Workspace() {
    const [kind, setKind] = useState<'personal' | 'team'>('personal');
    const [teamName, setTeamName] = useState('');
    const [error, setError] = useState<string | undefined>();
    const slug = slugify(teamName);

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (kind === 'team' && slug.length < 2) {
            setError('Enter a team name with at least 2 letters or numbers.');

            return;
        }

        writeSession({
            workspace:
                kind === 'team' ? { kind, name: teamName.trim() } : { kind },
        });
        router.visit('/start');
    };

    return (
        <OnboardingLayout
            step={1}
            title="How will you use Venn?"
            description="Pick one. You can switch to a team later in Settings."
        >
            <Head title="Workspace" />
            <form onSubmit={submit} noValidate>
                <fieldset>
                    <legend className="sr-only">Workspace type</legend>
                    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                        <ChoiceCard
                            name="kind"
                            value="personal"
                            icon="user"
                            title="Just me"
                            text="Hobbyist. Personal projects on your own account."
                            selected={kind === 'personal'}
                            onSelect={() => setKind('personal')}
                        />
                        <ChoiceCard
                            name="kind"
                            value="team"
                            icon="users"
                            title="With a team"
                            text="Share projects, deploys and alerts with your team."
                            selected={kind === 'team'}
                            onSelect={() => setKind('team')}
                        />
                    </div>
                </fieldset>

                {kind === 'team' && (
                    <TextField
                        className="mt-7 animate-in duration-300 fade-in slide-in-from-top-1"
                        label="Team name"
                        placeholder="Pixel Kopi"
                        autoFocus
                        value={teamName}
                        onChange={(e) => {
                            setTeamName(e.target.value);
                            setError(undefined);
                        }}
                        error={error}
                        hint={`Your team URL: venn.dev/${slug || 'your-team'}`}
                    />
                )}

                <PrimaryButton type="submit" className="mt-7 h-11">
                    {kind === 'team' ? 'Create team' : 'Continue'}
                </PrimaryButton>
            </form>
        </OnboardingLayout>
    );
}
