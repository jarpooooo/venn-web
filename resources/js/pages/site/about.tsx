import { Link } from '@inertiajs/react';
import { Seo } from '@/components/venn/seo';
import { cn } from '@/lib/utils';

const container = 'mx-auto w-full max-w-site px-4 md:px-6 xl:px-0';

const principles = [
    {
        title: 'Local first',
        body: 'Your project builds and runs on your computer. Deploying is there when you want it, not before.',
    },
    {
        title: 'Ask before installing',
        body: 'Venn never installs a runtime or package without showing you what it is and why it is needed.',
    },
    {
        title: 'Plain status',
        body: 'Live or Alert. When something needs you, Venn says what broke, where, and since when.',
    },
    {
        title: 'Honest limits',
        body: 'Public repos, JavaScript and static sites, a few projects per workspace. Small on purpose, and said up front.',
    },
];

/** W19 About. */
export default function About() {
    return (
        <>
            <Seo
                title="About"
                description="Who builds Venn and why: one place to set up, deploy and watch a JavaScript or static project."
            />
            <div className={cn(container, 'pt-12 pb-24 lg:pt-[100px]')}>
                <h1 className="max-w-[760px] font-display text-[40px] leading-tight font-bold tracking-[-1.12px] text-text-strong md:text-display">
                    Made by a developer who got tired of setup
                </h1>
                <p className="mt-4 max-w-[640px] text-lead text-text-muted">
                    Venn sets up the stack, runs the project on your computer,
                    ships it to Vercel and tells you when it breaks.
                </p>

                <section className="mt-16 grid gap-6 lg:grid-cols-[320px_minmax(0,640px)] lg:gap-[90px]">
                    <h2 className="font-display text-[28px] font-bold text-text-strong md:text-[32px]">
                        Why Venn exists
                    </h2>
                    <div className="flex flex-col gap-4 text-title leading-relaxed text-text-body">
                        <p>
                            Starting a project used to take the same afternoon:
                            pick a framework, find the right runtime version,
                            fix the PATH, write a deploy script, then wire up
                            some way to know when it breaks.
                        </p>
                        <p>
                            Venn puts those steps in one place. The desktop app
                            handles setup and local runs without an account. You
                            sign in only to deploy, watch metrics, or get alerts
                            in the app and by email.
                        </p>
                    </div>
                </section>

                <section className="mt-16">
                    <h2 className="font-display text-[28px] font-bold text-text-strong md:text-[32px]">
                        How we build it
                    </h2>
                    <ul className="mt-8 grid gap-x-12 gap-y-8 border-t border-line pt-8 md:grid-cols-2">
                        {principles.map((p, i) => (
                            <li key={p.title} className="flex gap-5">
                                <span className="font-mono text-small text-text-muted">
                                    0{i + 1}
                                </span>
                                <span>
                                    <span className="block text-lead font-semibold text-text-strong">
                                        {p.title}
                                    </span>
                                    <span className="mt-1.5 block text-title text-text-body">
                                        {p.body}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="mt-16 rounded-[14px] bg-surface-subtle px-6 py-8 md:px-10">
                    <h2 className="font-display text-[28px] font-bold text-text-strong md:text-[32px]">
                        Try it on your next project
                    </h2>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <Link
                            href="/download"
                            className="inline-flex h-11 items-center rounded-control bg-brand px-5 text-nav font-semibold text-brand-fg hover:opacity-90"
                        >
                            Download Venn
                        </Link>
                        <Link
                            href="/docs"
                            className="inline-flex h-11 items-center rounded-control border border-line-strong bg-surface px-5 text-nav font-semibold hover:bg-surface-muted"
                        >
                            Read the docs
                        </Link>
                    </div>
                    <p className="mt-5 text-title text-text-muted">
                        Free for local projects. Venn is a fictional brand made
                        as a design project in Yogyakarta.
                    </p>
                </section>
            </div>
        </>
    );
}
