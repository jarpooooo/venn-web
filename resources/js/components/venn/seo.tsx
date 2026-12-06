import { Head } from '@inertiajs/react';

/** Page title plus the description that search results and link previews show. */
export function Seo({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <Head title={title}>
            <meta
                head-key="description"
                name="description"
                content={description}
            />
            <meta head-key="og:title" property="og:title" content={title} />
            <meta
                head-key="og:description"
                property="og:description"
                content={description}
            />
        </Head>
    );
}
