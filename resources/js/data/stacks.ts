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

// Urutan sesuai W01 "Landing semua stack" (2076:178). 15 pertama tampil default.
export const stacks: Stack[] = [
    s('Python', 'python', 'Languages', 46),
    s('PHP', 'php', 'Languages', 69),
    s('JavaScript', 'javascript', 'Languages', 46),
    s('TypeScript', 'typescript', 'Languages', 46),
    s('Go', 'go', 'Languages', 74),
    s('Rust', 'rust', 'Languages', 46, true),
    s('Laravel', 'laravel', 'Frameworks', 44),
    s('Django', 'django', 'Frameworks', 36),
    s('Next.js', 'nextjs', 'Frameworks', 87, true),
    s('FastAPI', 'fastapi', 'Frameworks', 76),
    s('Flask', 'flask', 'Frameworks', 46, true),
    s('Rails', 'rails', 'Frameworks', 74),
    s('React', 'react', 'Libraries', 44),
    s('Vue', 'vue', 'Libraries', 46),
    s('Svelte', 'svelte', 'Libraries', 38),
    s('Tailwind CSS', 'tailwindcss', 'Libraries', 46),
    s('Express', 'express', 'Frameworks', 87, true),
    s('Nuxt', 'nuxt', 'Frameworks', 46),
    s('Astro', 'astro', 'Frameworks', 36),
    s('Remix', 'remix', 'Frameworks', 46, true),
    s('SvelteKit', 'sveltekit', 'Frameworks', 38),
    s('Alpine.js', 'alpinejs', 'Libraries', 46),
    s('HTMX', 'htmx', 'Libraries', 76),
    s('Ruby', 'ruby', 'Languages', 46),
    s('Java', 'java', 'Languages', 34),
    s('Kotlin', 'kotlin', 'Languages', 46),
    s('C#', 'csharp', 'Languages', 41),
    s('Elixir', 'elixir', 'Languages', 30),
    s('Dart', 'dart', 'Languages', 46),
    s('NestJS', 'nestjs', 'Frameworks', 46),
    s('Spring Boot', 'springboot', 'Frameworks', 46),
    s('Phoenix', 'phoenix', 'Frameworks', 46),
    s('Gin', 'gin', 'Frameworks', 29),
    s('Symfony', 'symfony', 'Frameworks', 46, true),
    s('ASP.NET Core', 'aspnetcore', 'Frameworks', 46),
    s('Angular', 'angular', 'Libraries', 43),
    s('Inertia.js', 'inertiajs', 'Libraries', 33),
    s('Livewire', 'livewire.png', 'Libraries', 64),
    s('Prisma', 'prisma', 'Libraries', 37, true),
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
