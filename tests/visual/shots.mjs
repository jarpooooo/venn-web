// Marketing screenshots (landing, download, changelog) taken from the real
// dashboard at 2x, light + dark. Uses the same throwaway SQLite DB as qa.mjs.
//
//   node tests/visual/shots.mjs          all
//   node tests/visual/shots.mjs landing  only files whose path contains "landing"
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const ROOT = resolve(import.meta.dirname, '../..');
const OUT = resolve(ROOT, 'storage/qa-screens');
const PUB = resolve(ROOT, 'public/img');
const DB = resolve(OUT, 'qa.sqlite');
const PORT = 8123;
const BASE = `http://127.0.0.1:${PORT}`;
const FILTER = process.argv[2] ?? '';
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
const I = seeded.incident;

// [file under public/img, path, viewport (CSS px, same ratio as the <img> slot)]
const SHOTS = [
    ['landing/hero-app', '/projects', [1080, 891]],
    ['landing/how-app', '/projects/new?source=github', [1100, 746]],
    ['landing/monitor-app', `/projects/${P}`, [1100, 744]],
    ['landing/ship-desktop', `/projects/${P}/deployments`, [1024, 800]],
    ['landing/ship-web', `/alerts/${I}`, [1024, 800]],
    ['download/desktop', '/deployments', [1100, 763]],
    ['changelog/v100', `/projects/${P}/deployments`, [1100, 698]],
    ['changelog/v090', `/alerts/${I}`, [1100, 698]],
].filter(([f]) => f.includes(FILTER));

const browser = await chromium.launch({ channel: 'msedge' });

try {
    for (const theme of THEMES) {
        const ctx = await browser.newContext({
            viewport: { width: 1100, height: 800 },
            colorScheme: theme,
            deviceScaleFactor: 2,
        });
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
        await page.waitForURL((url) => !url.pathname.startsWith('/login'));

        for (const [file, path, [w, h]] of SHOTS) {
            await page.setViewportSize({ width: w, height: h });
            await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
            await page.evaluate(() => document.fonts.ready);
            await page.waitForTimeout(1600); // enter animations finish
            await page.mouse.move(0, 0);
            const png = await page.screenshot({ type: 'png' });
            const b64 = await page.evaluate(async (data) => {
                const img = new Image();
                img.src = `data:image/png;base64,${data}`;
                await img.decode();
                const c = document.createElement('canvas');
                c.width = img.naturalWidth;
                c.height = img.naturalHeight;
                c.getContext('2d').drawImage(img, 0, 0);
                return c.toDataURL('image/webp', 0.92).split(',')[1];
            }, png.toString('base64'));
            const out = resolve(PUB, `${file}-${theme}.webp`);
            writeFileSync(out, Buffer.from(b64, 'base64'));
            console.log(`${file}-${theme}.webp ${w * 2}x${h * 2}`);
        }

        await ctx.close();
    }
} finally {
    await browser.close();
    server.kill();
}

console.log('finished');
