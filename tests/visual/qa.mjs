// Visual QA (fase D1): every main page at 1440x900 and 390x844, light + dark.
// Screenshots go to storage/qa-screens/ (git-ignored) with a report.json of
// automatic findings: horizontal scroll, small touch targets (390 only), low
// text contrast, disabled buttons that don't look disabled, console errors.
//
// Uses a throwaway SQLite DB in storage/qa-screens, never venn_dev.
// Needs built assets (npm run build) or a running `npm run dev`.
//
//   node tests/visual/qa.mjs            all pages
//   node tests/visual/qa.mjs projects   only scenarios whose name contains "projects"
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '../..');
const OUT = resolve(ROOT, 'storage/qa-screens');
const DB = resolve(OUT, 'qa.sqlite');
const PORT = 8123;
const BASE = `http://127.0.0.1:${PORT}`;
const FILTER = process.argv[2] ?? '';
const VIEWPORTS = [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
];
const THEMES = ['light', 'dark'];

if (existsSync(resolve(ROOT, 'bootstrap/cache/config.php'))) {
    throw new Error(
        'Config is cached; run php artisan config:clear so the QA database is used.',
    );
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
writeFileSync(DB, '');

const env = {
    ...process.env,
    APP_ENV: 'local',
    APP_URL: BASE,
    DB_CONNECTION: 'sqlite',
    DB_DATABASE: DB,
    SESSION_DRIVER: 'database',
    CACHE_STORE: 'array',
    QUEUE_CONNECTION: 'sync',
    // A dead SMTP server, so sign up shows the "mail failed" verify state.
    MAIL_MAILER: 'smtp',
    MAIL_HOST: '127.0.0.1',
    MAIL_PORT: '1',
};
const php = (args) =>
    execFileSync('php', args, { cwd: ROOT, env, encoding: 'utf8' });

php(['artisan', 'migrate', '--force', '--no-interaction']);
const seeded = JSON.parse(
    php(['artisan', 'tinker', '--execute', "require 'tests/visual/seed.php';"])
        .trim()
        .split('\n')
        .pop(),
);

// php -S directly (artisan serve starts a child that survives kill() on Windows).
// Laravel's router script expects to run from the public folder.
const server = spawn(
    'php',
    [
        '-S',
        `127.0.0.1:${PORT}`,
        resolve(
            ROOT,
            'vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php',
        ),
    ],
    {
        cwd: resolve(ROOT, 'public'),
        env,
        stdio: 'ignore',
    },
);
for (let i = 0; i < 60; i++) {
    const up = await new Promise((r) => {
        const sock = connect(PORT, '127.0.0.1', () => {
            sock.end();
            r(true);
        });
        sock.on('error', () => r(false));
    });

    if (up) {
        break;
    }

    await new Promise((r) => setTimeout(r, 250));
}

const P = seeded.project;
let signups = 0;

/** @type {{name: string, user: string|null, path: string, act?: (page: import('playwright').Page) => Promise<void>}[]} */
const scenarios = [
    { name: 'landing', user: null, path: '/' },
    { name: 'download', user: null, path: '/download' },
    { name: 'changelog', user: null, path: '/changelog' },
    { name: 'contact', user: null, path: '/contact' },
    { name: 'docs', user: null, path: '/docs' },
    { name: 'about', user: null, path: '/about' },
    { name: 'terms', user: null, path: '/terms' },
    { name: 'privacy', user: null, path: '/privacy' },
    { name: 'report', user: null, path: '/report' },
    { name: 'signin', user: null, path: '/login' },
    {
        name: 'signin-error',
        user: null,
        path: '/login',
        act: async (page) => {
            await page.fill('input[type=email]', seeded.email);
            await page.fill('input[type=password]', 'wrong-password');
            await page.click('button[type=submit]');
            await page.waitForTimeout(900);
        },
    },
    { name: 'signup', user: null, path: '/register' },
    {
        name: 'verify-mail-failed',
        user: null,
        path: '/register',
        act: async (page) => {
            await page.getByLabel('Name').fill('New Person');
            await page.fill('input[type=email]', `new${++signups}@qa.test`);
            await page.fill('input[type=password]', 'password-123');
            await page.click('button[type=submit]');
            await page.waitForURL('**/email/verify', { timeout: 15000 });
            await page.waitForTimeout(600);
        },
    },
    { name: 'forgot-password', user: null, path: '/forgot-password' },
    {
        name: 'reset-password',
        user: null,
        path: `/reset-password/${seeded.reset}?email=${encodeURIComponent(seeded.email)}`,
    },
    { name: 'verify', user: 'unverified@qa.test', path: '/email/verify' },
    {
        name: 'verify-wrong-code',
        user: 'unverified@qa.test',
        path: '/email/verify',
        act: (page) => typeCode(page, '000000'),
    },
    {
        name: 'verify-expired-code',
        user: 'unverified@qa.test',
        path: '/email/verify',
        act: (page) => typeCode(page, '123456'),
    },
    {
        name: 'projects-verify-email',
        user: 'unverified@qa.test',
        path: '/projects',
    },
    {
        name: 'import-github',
        user: seeded.email,
        path: '/projects/new?source=github',
    },
    { name: 'monitor-url', user: seeded.email, path: '/projects/new' },
    { name: 'start', user: 'empty@qa.test', path: '/start' },
    { name: 'workspace', user: 'empty@qa.test', path: '/workspace' },
    { name: 'projects-empty', user: 'empty@qa.test', path: '/projects' },
    { name: 'projects-limit', user: 'limit@qa.test', path: '/projects' },
    { name: 'projects', user: seeded.email, path: '/projects' },
    { name: 'project-overview', user: seeded.email, path: `/projects/${P}` },
    {
        name: 'project-deployments',
        user: seeded.email,
        path: `/projects/${P}/deployments`,
    },
    { name: 'deployments', user: seeded.email, path: '/deployments' },
    { name: 'monitoring', user: seeded.email, path: '/monitoring' },
    { name: 'alerts', user: seeded.email, path: '/alerts' },
    {
        name: 'incident',
        user: seeded.email,
        path: `/alerts/${seeded.incident}`,
    },
    {
        name: 'settings-workspace',
        user: seeded.email,
        path: '/settings/workspace',
    },
    { name: 'settings-account', user: seeded.email, path: '/settings/account' },
    { name: 'change-password', user: seeded.email, path: '/settings/password' },
    {
        name: 'dialog-delete-account',
        user: seeded.email,
        path: '/settings/account',
        act: (page) => openDialog(page, 'Delete account'),
    },
    {
        name: 'dialog-delete-project',
        user: seeded.email,
        path: `/projects/${P}/settings`,
        act: (page) => openDialog(page, 'Delete project'),
    },
].filter((s) => s.name.includes(FILTER));

async function typeCode(page, code) {
    await page.locator('input[inputmode=numeric]').fill(code);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(900);
}

async function openDialog(page, label) {
    await page.getByRole('button', { name: label }).last().click();
    await page.getByRole('dialog').waitFor();
    await page.waitForTimeout(400);
}

/** Runs in the page: returns a list of human-readable findings. */
function audit({ narrow }) {
    const issues = [];
    const vw = document.documentElement.clientWidth;
    const visible = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);

        return (
            r.width > 0 &&
            r.height > 0 &&
            s.visibility !== 'hidden' &&
            s.display !== 'none' &&
            Number(s.opacity) > 0.05
        );
    };
    const label = (el) =>
        `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.innerText || el.getAttribute('aria-label') || el.value || '').trim().slice(0, 30)}"`;

    if (document.documentElement.scrollWidth > vw + 1) {
        const wide = [...document.querySelectorAll('body *')]
            .filter(
                (el) =>
                    el.getBoundingClientRect().right > vw + 1 &&
                    !el.closest(
                        '.overflow-x-auto,.overflow-auto,[aria-hidden=true]',
                    ),
            )
            .slice(0, 3)
            .map(label);
        issues.push(
            `horizontal scroll ${document.documentElement.scrollWidth}px > ${vw}px: ${wide.join(', ')}`,
        );
    }

    const controls = [
        ...document.querySelectorAll(
            'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=tab]',
        ),
    ].filter(visible);

    if (narrow) {
        for (const el of controls) {
            const r = el.getBoundingClientRect();
            // Links inside running text are exempt (WCAG 2.5.8 inline exception).
            const inline =
                el.tagName === 'A' &&
                el.closest('p, li') &&
                getComputedStyle(el).display === 'inline';

            const srOnly = r.width <= 1 && r.height <= 1;

            if (
                !inline &&
                !srOnly &&
                (r.height < 40 || r.width < 24) &&
                !el.closest('[aria-hidden=true]')
            ) {
                issues.push(
                    `touch target ${Math.round(r.width)}x${Math.round(r.height)}: ${label(el)}`,
                );
            }
        }
    }

    for (const el of controls.filter(
        (c) => c.disabled || c.getAttribute('aria-disabled') === 'true',
    )) {
        const s = getComputedStyle(el);

        if (
            Number(s.opacity) > 0.7 &&
            s.cursor !== 'not-allowed' &&
            s.pointerEvents !== 'none'
        ) {
            issues.push(`disabled but looks enabled: ${label(el)}`);
        }
    }

    const parse = (c) => {
        const m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];

        return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 };
    };
    const lum = ({ r, g, b }) => {
        const f = (v) =>
            (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const background = (el) => {
        for (let n = el; n; n = n.parentElement) {
            const s = getComputedStyle(n);

            if (s.backgroundImage !== 'none') {
                return null; // images/gradients: can't judge
            }

            const c = parse(s.backgroundColor);

            if (c.a > 0.9) {
                return c;
            }
        }

        return parse(getComputedStyle(document.body).backgroundColor);
    };
    const seen = new Set();
    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
    );

    while (walker.nextNode()) {
        const el = walker.currentNode.parentElement;

        if (
            !el ||
            seen.has(el) ||
            !walker.currentNode.textContent.trim() ||
            !visible(el) ||
            el.closest('[aria-hidden=true], :disabled, [aria-disabled=true]')
        ) {
            continue;
        }

        seen.add(el);
        const s = getComputedStyle(el);
        const fg = parse(s.color);
        const bg = background(el);

        if (!bg || fg.a < 0.5) {
            continue;
        }

        const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
        const ratio = (hi + 0.05) / (lo + 0.05);
        const size = parseFloat(s.fontSize);
        const large =
            size >= 24 || (size >= 18.6 && Number(s.fontWeight) >= 700);

        if (ratio < (large ? 3 : 4.5)) {
            issues.push(`contrast ${ratio.toFixed(2)}: ${label(el)}`);
        }
    }

    // Text cut off without an ellipsis on purpose.
    for (const el of [
        ...document.querySelectorAll('h1,h2,h3,p,span,a,button,td,label'),
    ].filter(visible)) {
        const s = getComputedStyle(el);

        if (
            el.getBoundingClientRect().width > 1 &&
            s.overflow !== 'visible' &&
            s.textOverflow !== 'ellipsis' &&
            !s.webkitLineClamp?.match(/\d/) &&
            el.scrollWidth > el.clientWidth + 2 &&
            el.children.length === 0
        ) {
            issues.push(`text clipped: ${label(el)}`);
        }
    }

    return [...new Set(issues)];
}

const browser = await chromium.launch({ channel: 'msedge' });
const report = [];

try {
    for (const theme of THEMES) {
        for (const viewport of VIEWPORTS) {
            const contexts = new Map();
            const contextFor = async (user) => {
                // Scenarios with an action that changes state get a fresh context.
                if (contexts.has(user)) {
                    return contexts.get(user);
                }

                const ctx = await browser.newContext({
                    viewport,
                    colorScheme: theme,
                    deviceScaleFactor: 1,
                });
                await ctx.addCookies([
                    { name: 'appearance', value: theme, url: BASE },
                ]);
                await ctx.addInitScript(
                    (t) => localStorage.setItem('appearance', t),
                    theme,
                );

                if (user) {
                    const page = await ctx.newPage();
                    await page.goto(`${BASE}/login`);
                    await page.fill('input[type=email]', user);
                    await page.fill('input[type=password]', 'password');
                    await page.click('button[type=submit]');
                    await page.waitForURL(
                        (url) => !url.pathname.startsWith('/login'),
                    );
                    await page.close();
                }

                contexts.set(user, ctx);

                return ctx;
            };

            for (const s of scenarios) {
                const ctx =
                    s.user === null && s.act
                        ? await browser.newContext({
                              viewport,
                              colorScheme: theme,
                          })
                        : await contextFor(s.user);

                if (s.user === null && s.act) {
                    await ctx.addCookies([
                        { name: 'appearance', value: theme, url: BASE },
                    ]);
                    await ctx.addInitScript(
                        (t) => localStorage.setItem('appearance', t),
                        theme,
                    );
                }

                const page = await ctx.newPage();
                const errors = [];
                page.on('pageerror', (e) => errors.push(e.message));
                // 422 is the expected answer to a wrong code; anything else is a real error.
                page.on(
                    'console',
                    (m) =>
                        m.type() === 'error' &&
                        !/status of 422/.test(m.text()) &&
                        errors.push(m.text()),
                );

                const file = `${s.name}-${viewport.width}-${theme}.png`;
                let issues = [];

                try {
                    await page.goto(`${BASE}${s.path}`, {
                        waitUntil: 'networkidle',
                    });
                    await s.act?.(page);
                    await page.waitForTimeout(300);
                    issues = await page.evaluate(audit, {
                        narrow: viewport.width < 500,
                    });
                    // Dialogs are fixed to the viewport; a full-page shot would smear them.
                    await page.screenshot({
                        path: resolve(OUT, file),
                        fullPage: !s.name.startsWith('dialog'),
                    });
                } catch (e) {
                    issues.push(`FAILED: ${e.message.split('\n')[0]}`);
                }

                if (
                    !(await page.$('#app[data-page], [data-page]')) &&
                    !issues.some((i) => i.startsWith('FAILED'))
                ) {
                    issues.push('not an Inertia page (server error?)');
                }

                report.push({
                    shot: file,
                    url: page.url().replace(BASE, ''),
                    issues: [
                        ...issues,
                        ...errors.map((e) => `console: ${e.slice(0, 1800)}`),
                    ],
                });
                await page.close();

                if (s.user === null && s.act) {
                    await ctx.close();
                }
            }

            for (const ctx of contexts.values()) {
                await ctx.close();
            }
        }
    }
} finally {
    await browser.close();
    server.kill();
}

writeFileSync(resolve(OUT, 'report.json'), JSON.stringify(report, null, 2));
const bad = report.filter((r) => r.issues.length);
console.log(
    `${report.length} screenshots, ${bad.length} with findings -> storage/qa-screens/report.json`,
);
process.exitCode = bad.length ? 1 : 0;
