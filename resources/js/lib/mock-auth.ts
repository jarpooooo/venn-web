/**
 * Auth palsu untuk fase frontend. Disimpan di sessionStorage supaya alur
 * Sign up -> Verify -> Workspace -> Start membawa email/nama yang sama.
 * Ganti dengan Fortify saat backend dikerjakan.
 *
 * Aturan mock:
 * - Akun demo: fajar@example.com / password123
 * - Akun yang baru dibuat di Sign up juga bisa dipakai Sign in.
 * - Kode verifikasi yang benar: 482913 (selain itu = salah / kedaluwarsa).
 */

export const DEMO_USER = {
    name: 'Fajar',
    email: 'fajar@example.com',
    password: 'password123',
};

export const VALID_CODE = '482913';

type Session = {
    name: string;
    email: string;
    password?: string;
    workspace?: { kind: 'personal' | 'team'; name?: string };
};

const KEY = 'venn.mock-auth';

export function readSession(): Session | null {
    try {
        const raw = sessionStorage.getItem(KEY);

        return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
        return null;
    }
}

export function writeSession(patch: Partial<Session>) {
    try {
        const next = { ...(readSession() ?? DEMO_USER), ...patch };
        sessionStorage.setItem(KEY, JSON.stringify(next));
    } catch {
        // Storage tidak tersedia (private mode): alur tetap jalan tanpa ingat data.
    }
}

export function clearSession() {
    try {
        sessionStorage.removeItem(KEY);
    } catch {
        // abaikan
    }
}

export function checkCredentials(email: string, password: string): boolean {
    const e = email.trim().toLowerCase();
    const stored = readSession();

    if (e === DEMO_USER.email && password === DEMO_USER.password) {
        return true;
    }

    return (
        !!stored?.password && stored.email === e && stored.password === password
    );
}

export const isEmail = (v: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** "Pixel Kopi" -> "pixel-kopi" */
export const slugify = (v: string) =>
    v
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
