// Teks W02 Download.

export const release = {
    version: '1.0.0',
    date: '14 November 2026',
};

export type Platform = {
    id: 'macos' | 'windows' | 'linux';
    name: string;
    support: string;
    builds: { label: string; file: string }[];
    commandLabel: string;
    command: string;
    requirements: string[];
    /** Kartu "Looks like you are on ..." di hero */
    detected: {
        title: string;
        size: string;
        primary: string;
        secondary: { label: string; href: string };
    };
};

export const downloadPlatforms: Platform[] = [
    {
        id: 'macos',
        name: 'macOS',
        support: 'macOS 12 or later',
        builds: [
            { label: 'Apple silicon', file: '.dmg · 142 MB' },
            { label: 'Intel', file: '.dmg · 151 MB' },
        ],
        detected: {
            title: 'macOS · Apple silicon',
            size: '142 MB',
            primary: 'Download .dmg',
            secondary: { label: 'Intel version', href: '#macos' },
        },
        commandLabel: 'Or with a package manager',
        command: 'brew install --cask venn',
        requirements: [
            'macOS 12 Monterey or later',
            'Apple silicon or Intel',
            '4 GB RAM, 1 GB free disk',
        ],
    },
    {
        id: 'windows',
        name: 'Windows',
        support: 'Windows 10 (64-bit) and 11',
        builds: [
            { label: 'x64 installer', file: '.exe · 128 MB' },
            { label: 'ARM64 installer', file: '.exe · 124 MB' },
        ],
        detected: {
            title: 'Windows · x64',
            size: '128 MB',
            primary: 'Download .exe',
            secondary: { label: 'ARM64 version', href: '#windows' },
        },
        commandLabel: 'Or with a package manager',
        command: 'winget install Venn.Venn',
        requirements: [
            'Windows 10 64-bit or Windows 11',
            'x64 or ARM64',
            '4 GB RAM, 1 GB free disk',
        ],
    },
    {
        id: 'linux',
        name: 'Linux',
        support: 'Ubuntu 22.04+, Debian 12+, Fedora 39+',
        builds: [
            { label: 'Debian / Ubuntu', file: '.deb · 118 MB' },
            { label: 'Fedora', file: '.rpm · 118 MB' },
            { label: 'Any distro', file: '.AppImage · 131 MB' },
        ],
        detected: {
            title: 'Linux · Debian / Ubuntu',
            size: '118 MB',
            primary: 'Download .deb',
            secondary: { label: 'Other formats', href: '#linux' },
        },
        commandLabel: 'Or with one command',
        command: 'curl -fsSL get.venn.dev | sh',
        requirements: [
            'glibc 2.35 or newer',
            'x64',
            '4 GB RAM, 1 GB free disk',
        ],
    },
];
