# Venn Web

Dashboard dan website Venn: deploy dan monitoring project JavaScript/static.
Laravel 12 + Inertia React + TypeScript + Tailwind + MySQL, auth dengan Fortify.

## Setup lokal (Windows)

Butuh PHP 8.4, Composer, Node.js 22 dan MySQL lokal (mis. lewat TablePlus/XAMPP).

1. Buat database kosong `venn_dev` di MySQL.
2. Salin env dan isi password MySQL kamu:
    ```
    copy .env.example .env
    composer install
    npm install
    php artisan key:generate
    php artisan migrate
    ```
3. Jalankan app (dua terminal):
    ```
    php artisan serve
    npm run dev
    ```
    Buka http://localhost:8000.

Sign in dengan GitHub: buat OAuth app di github.com/settings/developers (callback `http://localhost:8000/auth/github/callback`), lalu isi `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI` di `.env`.

Kode verifikasi email: dengan `MAIL_MAILER=log` kodenya masuk ke `storage/logs/laravel.log`.
Untuk kirim email asli, isi `MAIL_*` dengan login SMTP (jangan commit `.env`).

### Data demo (opsional)

```
php artisan db:seed --class=DemoSeeder
```

Membuat user `demo@venn.test` (password dicetak di console), 3 project, beberapa
deployment dan 1 incident terbuka. Tidak jalan di production dan hanya mengganti
data user demo itu sendiri.

## Test

```
php artisan test        # Pest
npm run build
npx tsc --noEmit
npm run check           # format + lint
```

QA visual (screenshot 1440 dan 390, light + dark, hasil di `storage/qa-screens/`):

```
php artisan serve        # terminal lain
node tests/visual/qa.mjs
```

## Batas produk

- Deploy lewat satu akun Vercel milik Venn, alamat default `*.vercel.app`. Venn mengunduh repo publik dari GitHub lalu mengunggah file-nya ke Vercel (Vercel tidak bisa mengambil repo orang lain sendiri), dan Vercel yang membangunnya. Staging dan production sama-sama jadi deployment production di project Vercel yang sama.
- Deploy manual saja. Hanya repo GitHub publik. Hanya project JavaScript/static.
- Monitoring untuk project Venn dan URL publik apa pun (alamat private/lokal ditolak).
- Alert: di dalam app dan email. Setelah N cek gagal beruntun (default 3) incident dibuka dan email dikirim sekali; incident selesai sendiri saat cek sukses lagi.
- Team = satu owner, belum ada undangan anggota.
- Per workspace: 5 project, 10 deploy per hari (reset 00:00 UTC), 1 project dengan cek tiap 1 menit.
- Email belum terverifikasi tidak bisa deploy atau import dari GitHub.

## Belum dikerjakan

- Rollback instan Vercel (sekarang rollback membangun ulang commit lama) dan domain custom.
- Pemantau error (Sentry dan sejenisnya): butuh paket baru, belum dipasang.
- Tombol ganti workspace di sidebar (API `PUT /api/v1/me/workspace` sudah ada).
- Tes browser otomatis di CI (QA visual masih manual).
- GitHub login dan deploy belum dicoba lewat akun produksi sungguhan.

Dokumentasi API: [docs/api.md](docs/api.md). Menjalankan di server, backup, ganti token: [docs/deploy.md](docs/deploy.md).
