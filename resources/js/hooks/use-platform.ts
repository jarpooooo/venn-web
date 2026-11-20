import { useEffect, useState } from 'react';

export type DesktopOS = 'macos' | 'windows' | 'linux';

type NavigatorUAData = { platform?: string };

/** Tebak OS pengunjung dari browser. Kalau tidak jelas (mobile, dll) pakai fallback. */
export function detectOS(fallback: DesktopOS = 'macos'): DesktopOS {
    if (typeof navigator === 'undefined') {
        return fallback;
    }

    const uaData = (
        navigator as Navigator & { userAgentData?: NavigatorUAData }
    ).userAgentData;
    const source =
        `${uaData?.platform ?? ''} ${navigator.userAgent}`.toLowerCase();

    if (/android|iphone|ipad|ipod/.test(source)) {
        return fallback;
    }

    if (source.includes('win')) {
        return 'windows';
    }

    if (source.includes('mac')) {
        return 'macos';
    }

    if (
        source.includes('linux') ||
        source.includes('x11') ||
        source.includes('cros')
    ) {
        return 'linux';
    }

    return fallback;
}

/**
 * OS pengunjung. Render pertama selalu `fallback` (sama dengan SSR),
 * lalu diganti hasil deteksi setelah mount.
 */
export function usePlatform(fallback: DesktopOS = 'macos') {
    const [os, setOs] = useState<DesktopOS>(fallback);

    useEffect(() => {
        setOs(detectOS(fallback));
    }, [fallback]);

    return os;
}
