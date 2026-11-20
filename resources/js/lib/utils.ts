import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * Ukuran teks custom dari app.css (@theme --text-*). Tanpa ini twMerge
 * mengira `text-small` adalah warna dan membuangnya saat digabung `text-success`.
 */
const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            text: [
                '2xs',
                'caption',
                'small',
                'body',
                'nav',
                'title',
                'lead',
                'h2',
                'h3',
                'h4',
                'display',
            ],
        },
    },
});

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}
