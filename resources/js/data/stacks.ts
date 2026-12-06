export type StackCategory = 'Languages' | 'Frameworks' | 'Libraries';

export type Stack = {
    name: string;
    /** Nama file di public/img/stacks (tanpa ekstensi kalau svg) */
    logo: string;
    category: StackCategory;
    /** Lebar logo dalam slot 64px (dari Figma) */
    logoWidth: number;
    /** Logo hitam: dibalik warnanya di dark mode */
    mono?: boolean;
};

const s = (
    name: string,
    logo: string,
    category: StackCategory,
    logoWidth: number,
    mono = false,
): Stack => ({ name, logo, category, logoWidth, mono });

// Urutan W01 "Landing semua stack" (2076:178), hanya JS/static (keputusan produk). 15 pertama tampil default.
export const stacks: Stack[] = [
    s('JavaScript', 'javascript', 'Languages', 46),
    s('TypeScript', 'typescript', 'Languages', 46),
    s('Next.js', 'nextjs', 'Frameworks', 87, true),
    s('React', 'react', 'Libraries', 44),
    s('Vue', 'vue', 'Libraries', 46),
    s('Svelte', 'svelte', 'Libraries', 38),
    s('Tailwind CSS', 'tailwindcss', 'Libraries', 46),
    s('Nuxt', 'nuxt', 'Frameworks', 46),
    s('Astro', 'astro', 'Frameworks', 36),
    s('Remix', 'remix', 'Frameworks', 46, true),
    s('SvelteKit', 'sveltekit', 'Frameworks', 38),
    s('Alpine.js', 'alpinejs', 'Libraries', 46),
    s('HTMX', 'htmx', 'Libraries', 76),
    s('Angular', 'angular', 'Libraries', 43),
    s('Bootstrap', 'bootstrap', 'Libraries', 46),
    s('jQuery', 'jquery', 'Libraries', 46),
];

export const STACK_PREVIEW = 15;

export const stackLogoSrc = (logo: string) =>
    `/img/stacks/${logo.includes('.') ? logo : `${logo}.svg`}`;

export const stackCounts = {
    All: stacks.length,
    Languages: stacks.filter((x) => x.category === 'Languages').length,
    Frameworks: stacks.filter((x) => x.category === 'Frameworks').length,
    Libraries: stacks.filter((x) => x.category === 'Libraries').length,
} satisfies Record<'All' | StackCategory, number>;
