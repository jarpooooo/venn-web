import { router } from '@inertiajs/react';
import Lenis from 'lenis';
import { useEffect } from 'react';
import 'lenis/dist/lenis.css';

/**
 * Smooth scroll (Lenis) untuk website publik.
 * - Mati kalau pengguna memilih "reduce motion".
 * - Link #anchor ikut di-scroll halus (offset untuk navbar sticky).
 * - Tidak ikut campur di dalam dialog / Sheet.
 * - Setelah pindah halaman Inertia, langsung ke atas (atau ke #hash).
 */
export function useLenis() {
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const lenis = new Lenis({
            lerp: 0.12,
            wheelMultiplier: 1,
            anchors: { offset: -88 },
            prevent: (node) =>
                !!node.closest('[role="dialog"], [data-lenis-prevent]'),
        });

        let frame = 0;
        const raf = (time: number) => {
            lenis.raf(time);
            frame = requestAnimationFrame(raf);
        };
        frame = requestAnimationFrame(raf);

        const off = router.on('navigate', () => {
            const hash = window.location.hash;
            const target = hash ? document.querySelector(hash) : null;

            if (target instanceof HTMLElement) {
                lenis.scrollTo(target, { offset: -88, immediate: true });
            } else {
                lenis.scrollTo(0, { immediate: true });
            }
        });

        return () => {
            off();
            cancelAnimationFrame(frame);
            lenis.destroy();
        };
    }, []);
}
