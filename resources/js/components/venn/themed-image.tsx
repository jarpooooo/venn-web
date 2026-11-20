import { useAppearance } from '@/hooks/use-appearance';

/**
 * Gambar export Figma dengan versi light dan dark (…-light.webp / …-dark.webp).
 * Hanya versi tema aktif yang dirender, jadi hanya satu file yang diunduh.
 */
export function ThemedImage({
    base,
    alt,
    width,
    height,
    className,
    priority = false,
}: {
    /** Path tanpa akhiran, contoh "/img/landing/hero-app" */
    base: string;
    alt: string;
    width: number;
    height: number;
    className?: string;
    /** true untuk gambar di layar pertama (LCP): eager + fetchpriority high */
    priority?: boolean;
}) {
    const { resolvedAppearance } = useAppearance();

    return (
        <img
            src={`${base}-${resolvedAppearance}.webp`}
            alt={alt}
            width={width}
            height={height}
            decoding="async"
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            className={className}
        />
    );
}
