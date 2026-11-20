import { useSyncExternalStore } from 'react';

/**
 * Status insiden palsu yang dibagi semua halaman dashboard:
 * - rolledBack: invoice-desk sudah di-roll back ke v1.8.1 (W17)
 * - mutedUntil: alert di-mute sampai waktu ini (ms)
 * Disimpan di sessionStorage supaya bertahan saat pindah halaman.
 */
type IncidentState = { rolledBack: boolean; mutedUntil: number | null };

const KEY = 'venn.mock-incident';
const initial: IncidentState = { rolledBack: false, mutedUntil: null };
const listeners = new Set<() => void>();
let state: IncidentState = load();

function load(): IncidentState {
    try {
        const raw = sessionStorage.getItem(KEY);

        return raw
            ? { ...initial, ...(JSON.parse(raw) as IncidentState) }
            : initial;
    } catch {
        return initial;
    }
}

function set(patch: Partial<IncidentState>) {
    state = { ...state, ...patch };

    try {
        sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
        // abaikan
    }

    listeners.forEach((l) => l());
}

export const incident = {
    rollBack: () => set({ rolledBack: true, mutedUntil: null }),
    mute: (minutes: number) =>
        set({ mutedUntil: Date.now() + minutes * 60_000 }),
    unmute: () => set({ mutedUntil: null }),
    reset: () => set(initial),
};

export function useIncident() {
    const s = useSyncExternalStore(
        (cb) => {
            listeners.add(cb);

            return () => listeners.delete(cb);
        },
        () => state,
        () => initial,
    );

    return {
        ...s,
        /** Jumlah alert terbuka untuk badge sidebar dan titik lonceng */
        openCount: s.rolledBack ? 0 : 1,
        muted: s.mutedUntil !== null && s.mutedUntil > Date.now(),
    };
}
