# Deploy dan operasi Venn

Catatan untuk menjalankan Venn di server (bukan laptop). Semua perintah dari folder project.

## 1. Siapkan `.env` produksi

Mulai dari `.env.example`, lalu ubah:

```
APP_ENV=production
APP_DEBUG=false
APP_URL=https://alamat-venn-kamu.com
SESSION_SECURE_COOKIE=true
SESSION_DOMAIN=null

DB_CONNECTION=mysql
DB_DATABASE=...          # database produksi, bukan venn_dev

MAIL_MAILER=smtp         # bukan "log": kode verifikasi dan email alert harus terkirim
MAIL_HOST=...
MAIL_PORT=587
MAIL_USERNAME=...
MAIL_PASSWORD=...
MAIL_FROM_ADDRESS=noreply@alamat-venn-kamu.com
MAIL_REPORTS_TO=abuse@alamat-venn-kamu.com

GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GITHUB_REDIRECT_URI="${APP_URL}/auth/github/callback"
GITHUB_API_TOKEN=...     # opsional, menaikkan batas GitHub API
VERCEL_TOKEN=...         # akun Vercel milik Venn
VERCEL_TEAM_ID=...       # kosong kalau akun personal
```

Di belakang proxy/load balancer, atur `TrustProxies` supaya HTTPS dan IP asli terbaca.

## 2. Pasang

```
composer install --no-dev --optimize-autoloader
npm ci && npm run build
php artisan migrate --force
php artisan config:cache && php artisan route:cache && php artisan view:cache
```

Jangan pernah `migrate:fresh`, `migrate:reset` atau `db:wipe` di produksi.

## 3. Proses yang harus selalu hidup

| Proses    | Perintah                                         | Kalau mati                                          |
| --------- | ------------------------------------------------ | --------------------------------------------------- |
| Worker    | `php artisan queue:work --tries=1 --timeout=300` | deploy menggantung di "queued"                      |
| Scheduler | cron: `* * * * * php artisan schedule:run`       | cek terjadwal, email alert, prune, watcher berhenti |

Pakai Supervisor atau systemd untuk worker, supaya hidup lagi sendiri. Contoh Supervisor (`/etc/supervisor/conf.d/venn-worker.conf`):

```
[program:venn-worker]
command=php /var/www/venn/artisan queue:work --tries=1 --timeout=300 --max-time=3600
directory=/var/www/venn
user=www-data
autostart=true
autorestart=true
stopwaitsecs=330
stdout_logfile=/var/log/venn-worker.log
```

Scheduler cukup satu baris cron: `* * * * * www-data cd /var/www/venn && php artisan schedule:run >> /dev/null 2>&1`.
 Setelah deploy kode baru jalankan `php artisan queue:restart`.

Scheduler menjalankan: `monitoring:run` (tiap menit), `queue:watch-failed` (tiap jam), `model:prune` (03:00, hapus checks lebih dari 35 hari), `queue:prune-failed` (harian).

## 4. Memantau

- Log: `storage/logs/laravel.log`. `queue:watch-failed` menulis error kalau ada job gagal dalam 1 jam terakhir. Pasang alert di log itu.
- Job gagal: `php artisan queue:failed`, ulangi dengan `php artisan queue:retry all`.
- **Sentry** terpasang (`sentry/sentry-laravel`). Isi `SENTRY_LARAVEL_DSN` di `.env` produksi dan pakai `SENTRY_TRACES_SAMPLE_RATE=0.1`. Kosongkan DSN untuk mematikannya. Error web, API, job, dan scheduler masuk ke project `venn-web` di Sentry. Tes tidak mengirim apa pun (DSN kosong di `phpunit.xml`).
- Composer di mesin dengan PHP 8.4.0 gagal resolve karena paket terkunci minta 8.4.1. Di server pakai PHP 8.4.1+. Di laptop pakai `--ignore-platform-req=php`.

## 5. Backup

- Backup MySQL harian: `mysqldump --single-transaction DB_NAME | gzip > venn-$(date +%F).sql.gz`, simpan di luar server. Uji pulihkan sebulan sekali.
- Yang penting di database: `users`, `workspaces`, `projects` (termasuk `vercel_project_id`), `deployments`. Tabel `checks` boleh hilang.
- `.env` disimpan terpisah dan aman. Tanpa `APP_KEY` yang sama, sesi dan data terenkripsi tidak terbaca.

## 6. Ganti token

- **Vercel**: buat token baru di akun Vercel Venn, ubah `VERCEL_TOKEN`, `php artisan config:cache`, `php artisan queue:restart`, lalu hapus token lama.
- **GitHub OAuth**: buat client secret baru, ubah `GITHUB_CLIENT_SECRET`, cache ulang config, hapus secret lama.
- Kalau token bocor, cabut dulu di Vercel/GitHub, baru ganti.

## 7. Masalah umum

- **Deploy menggantung di "queued"**: worker mati. Hidupkan, lalu deploy lama yang macet akan jalan sendiri.
- **Deploy "building" terlalu lama**: batas 15 menit, lalu otomatis gagal. Pengguna juga bisa menekan Cancel deploy.
- **Semua cek "No response"**: periksa CA bundle PHP (`curl.cainfo`, `openssl.cafile` di php.ini) dan DNS keluar dari server.
- **Batas akun Vercel (belum diverifikasi, cek sendiri di <https://vercel.com/docs/limits>)**: akun Venn sekarang satu akun personal, token tanpa team, dan API tidak menyebut paketnya. Dari ingatan saya paket Hobby dibatasi sekitar 100 deploy per hari untuk seluruh akun dan hanya untuk pemakaian non-komersial. Kalau benar, dengan batas Venn 10 deploy per hari per workspace, hanya sekitar 10 workspace yang bisa deploy penuh sehari, dan melayani pelanggan dari satu akun Hobby bisa melanggar syarat Vercel. Untuk pemakaian nyata, pakai paket Pro dan team, lalu isi `VERCEL_TEAM_ID`.
- **Batas akun Vercel (lanjutan)**: akun Venn satu untuk semua pengguna. Cek batas project, deploy per hari, dan bandwidth paket Vercel yang dipakai. Batas Venn per workspace (5 project, 10 deploy/hari) ada di `WorkspaceLimits`.
