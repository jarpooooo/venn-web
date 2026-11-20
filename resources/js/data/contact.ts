import type { IconName } from '@/lib/icon-map';

// Isi W04 Contact.

export const channels: {
    icon: IconName;
    title: string;
    text: string;
    action: string;
    href: string;
}[] = [
    {
        icon: 'help',
        title: 'Help and docs',
        text: 'Guides for setup, runtimes and deploys.',
        action: 'Open docs',
        href: '/docs',
    },
    {
        icon: 'github',
        title: 'Report a bug',
        text: 'Open an issue with steps to reproduce.',
        action: 'GitHub issues',
        href: '#',
    },
    {
        icon: 'users',
        title: 'Community',
        text: 'Ask other Venn users and share setups.',
        action: 'Join the forum',
        href: '#',
    },
    {
        icon: 'image',
        title: 'Press and brand',
        text: 'Logo files, colors and usage rules.',
        action: 'Brand kit',
        href: '#',
    },
];

export const topics = [
    'Question about deploys',
    'Question about the desktop app',
    'Billing and accounts',
    'Press and brand',
    'Something else',
];

export const facts: {
    icon: IconName;
    label: string;
    value: string;
    live?: boolean;
}[] = [
    { icon: 'clock', label: 'Response time', value: 'Within 2 working days' },
    {
        icon: 'activity',
        label: 'Service status',
        value: 'All systems normal',
        live: true,
    },
    { icon: 'pin', label: 'Based in', value: 'Yogyakarta, Indonesia' },
];

// Jawaban pertama dari Figma, sisanya ditulis mengikuti nada yang sama.
export const faqs = [
    {
        q: 'Do I need an account to use Venn?',
        a: 'No. Local projects work without an account. You only sign in to deploy to Venn Cloud or use the mobile app.',
    },
    {
        q: 'Which stacks are supported?',
        a: '41 languages, frameworks and libraries, including Python, PHP, Node.js, Go, Laravel, Django and Next.js. The full list is on the home page.',
    },
    {
        q: 'Can I move an existing project into Venn?',
        a: 'Yes. Open the folder in the desktop app. Venn reads the project files, suggests runtime versions and keeps your code as it is.',
    },
    {
        q: 'How do I report a security issue?',
        a: 'Email security@venn.dev with the details. Please do not open a public GitHub issue for security problems.',
    },
];
