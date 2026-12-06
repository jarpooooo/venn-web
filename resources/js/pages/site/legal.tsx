import { Link } from '@inertiajs/react';
import { Seo } from '@/components/venn/seo';
import { legalPages } from '@/data/legal';
import { cn } from '@/lib/utils';

const container = 'mx-auto w-full max-w-site px-4 md:px-6 xl:px-0';

/** W21 Privacy policy, W22 Terms of use. */
export default function Legal({ page }: { page: 'privacy' | 'terms' }) {
    const doc = legalPages[page];

    return (
        <>
            <Seo title={doc.title} description={`${doc.title} for Venn.`} />
            <div
                className={cn(
                    container,
                    'grid gap-10 pt-10 pb-20 lg:grid-cols-[230px_minmax(0,680px)] lg:gap-[90px] lg:pt-[70px]',
                )}
            >
                <aside className="lg:sticky lg:top-24 lg:self-start">
                    <p className="text-caption font-semibold text-text-strong">
                        Legal
                    </p>
                    <nav
                        aria-label="Legal"
                        className="mt-3 flex flex-col gap-1"
                    >
                        {(['privacy', 'terms'] as const).map((p) => (
                            <Link
                                key={p}
                                href={`/${p}`}
                                aria-current={p === page ? 'page' : undefined}
                                className={cn(
                                    'rounded-control px-3 py-1.5 text-small',
                                    p === page
                                        ? 'bg-surface-muted font-semibold text-text-strong'
                                        : 'text-text-body hover:text-text-strong',
                                )}
                            >
                                {legalPages[p].title}
                            </Link>
                        ))}
                    </nav>
                    <p className="mt-7 hidden text-caption font-semibold text-text-strong lg:block">
                        On this page
                    </p>
                    <nav
                        aria-label="On this page"
                        className="mt-3 hidden flex-col gap-2 lg:flex"
                    >
                        {doc.sections.map((s) => (
                            <a
                                key={s.id}
                                href={`#${s.id}`}
                                className="px-3 text-small text-text-body hover:text-text-strong"
                            >
                                {s.title}
                            </a>
                        ))}
                    </nav>
                </aside>

                <article>
                    <h1 className="font-display text-[36px] leading-tight font-bold text-text-strong md:text-[44px]">
                        {doc.title}
                    </h1>
                    <p className="mt-3 text-lead text-text-muted">{doc.lead}</p>
                    <div className="mt-6 rounded-card bg-surface-subtle px-4 py-3">
                        <p className="text-caption font-semibold">
                            Last updated {doc.updated}
                        </p>
                        <p className="mt-1 text-caption text-text-muted">
                            Venn is a fictional brand. This page shows how the
                            policy would read in the product. It is not a real
                            legal agreement.
                        </p>
                    </div>
                    <hr className="my-8 border-line" />
                    {doc.sections.map((s) => (
                        <section
                            key={s.id}
                            id={s.id}
                            className="mb-9 scroll-mt-24"
                        >
                            <h2 className="text-[26px] font-semibold text-text-strong">
                                {s.title}
                            </h2>
                            {s.body.map((p) => (
                                <p
                                    key={p}
                                    className="mt-3 text-title leading-relaxed text-text-body"
                                >
                                    {p.includes('report form') ? (
                                        <>
                                            {p.replace('report form.', '')}
                                            <Link
                                                href="/report"
                                                className="font-semibold underline"
                                            >
                                                report form
                                            </Link>
                                            .
                                        </>
                                    ) : (
                                        p
                                    )}
                                </p>
                            ))}
                        </section>
                    ))}
                </article>
            </div>
        </>
    );
}
