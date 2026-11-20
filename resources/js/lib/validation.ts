/** Small client-side checks shared by the account forms. The server validates again. */

export const isEmail = (v: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** "Pixel Kopi" -> "pixel-kopi" */
export const slugify = (v: string) =>
    v
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
