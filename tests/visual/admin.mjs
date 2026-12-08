// Admin panel screenshots at 1440 and 390, light + dark, on a throwaway SQLite DB.
//
//   node tests/visual/admin.mjs
import { execFileSync, spawn } from 'node:child_process';
import {
    existsSync,
    mkdirSync,
    renameSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { connect } from 'node:net';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '../..');
const OUT = resolve(ROOT, 'storage/qa-screens');
const DB = resolve(OUT, 'qa.sqlite');
const PORT = 8124;
const BASE = `http://127.0.0.1:${PORT}`;

if (existsSync(resolve(ROOT, 'bootstrap/cache/config.php'))) {
    throw new Error('Config is cached; run php artisan config:clear first.');
}

// A leftover Vite hot file would send the page to a dead dev server: use the build.
const HOT = resolve(ROOT, 'public/hot');
const hotParked = existsSync(HOT);
if (hotParked) renameSync(HOT, `${HOT}.qa-bak`);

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
    MAIL_MAILER: 'log',
};
const php = (args) =>
    execFileSync('php', args, { cwd: ROOT, env, encoding: 'utf8' });

php(['artisan', 'migrate', '--force', '--no-interaction']);
const seeded = JSON.parse(
    php([
        'artisan',
        'tinker',
        '--execute',
        "require 'tests/visual/seed-admin.php';",
    ])
        .trim()
        .split('\n')
        .pop(),
);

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
    { cwd: resolve(ROOT, 'public'), env, stdio: 'ignore' },
);

for (let i = 0; i < 60; i++) {
    const up = await new Promise((r) => {
        const s = connect(PORT, '127.0.0.1', () => {
            s.end();
            r(true);
        });
        s.on('error', () => r(false));
    });
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
}

const PAGES = [
    ['users', '/admin/users'],
    ['user', `/admin/users/${seeded.user}`],
    ['imports', '/admin/imports'],
    ['reports', '/admin/reports'],
    ['report', `/admin/reports/${seeded.report}`],
];
const SIZES = [
    ['1440', 1440, 900],
    ['390', 390, 844],
];

const browser = await chromium.launch({ channel: 'msedge' });

try {
    for (const theme of ['light', 'dark']) {
        const ctx = await browser.newContext({ colorScheme: theme });
        await ctx.addCookies([{ name: 'appearance', value: theme, url: BASE }]);
        await ctx.addInitScript(
            (t) => localStorage.setItem('appearance', t),
            theme,
        );
        const page = await ctx.newPage();
        await page.goto(`${BASE}/login`);
        await page.fill('input[type=email]', seeded.email);
        await page.fill('input[type=password]', 'password');
        await page.click('button[type=submit]');
        await page.waitForURL((u) => !u.pathname.startsWith('/login'));

        for (const [label, w, h] of SIZES) {
            await page.setViewportSize({ width: w, height: h });
            for (const [name, path] of PAGES) {
                await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
                await page.evaluate(() => document.fonts.ready);
                const overflow = await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth >
                        window.innerWidth,
                );
                if (overflow)
                    console.log(
                        `HORIZONTAL OVERFLOW: ${name} ${label} ${theme}`,
                    );
                await page.screenshot({
                    path: resolve(OUT, `${name}-${label}-${theme}.png`),
                    fullPage: true,
                });
            }

            if (theme === 'light') {
                await page.goto(`${BASE}/admin/reports/${seeded.report}`, {
                    waitUntil: 'networkidle',
                });
                await page
                    .getByRole('button', { name: 'Take down project' })
                    .first()
                    .click();
                await page.waitForTimeout(400);
                await page.screenshot({
                    path: resolve(OUT, `dialog-${label}-${theme}.png`),
                });
                await page.keyboard.press('Escape');
            }
        }
        await ctx.close();
    }

    // Decide for real once: take it down, then screenshot the result.
    const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
    });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/login`);
    await page.fill('input[type=email]', seeded.email);
    await page.fill('input[type=password]', 'password');
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'));
    await page.goto(`${BASE}/admin/reports/${seeded.report}`, {
        waitUntil: 'networkidle',
    });
    await page
        .getByRole('button', { name: 'Take down project' })
        .first()
        .click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Take down project' })
        .click();
    await page
        .getByText('Project suspended.')
        .first()
        .waitFor({ timeout: 15000 });
    await page.waitForTimeout(300);
    await page.screenshot({
        path: resolve(OUT, 'taken-down-1440-light.png'),
        fullPage: true,
    });
    console.log('done', OUT);
} finally {
    await browser.close();
    server.kill();
    if (hotParked) renameSync(`${HOT}.qa-bak`, HOT);
}
