<?php

use App\Http\Controllers\ConsoleSettingsController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::inertia('/', 'site/landing')->name('home');
Route::inertia('/download', 'site/download')->name('download');
Route::inertia('/changelog', 'site/changelog')->name('changelog');
Route::inertia('/contact', 'site/contact')->name('contact');
// Akun: sign in / sign up / reset / verify are Fortify routes (/login, /register,
// /forgot-password, /reset-password, /email/verify) rendering the Venn pages.
Route::redirect('/signin', '/login')->name('account.signin');
Route::redirect('/signup', '/register')->name('account.signup');
Route::redirect('/verify', '/email/verify')->name('account.verify');
Route::inertia('/workspace', 'account/workspace')->name('account.workspace');
Route::inertia('/start', 'account/start')->name('account.start');

// Dashboard (mock data)
Route::inertia('/projects', 'console/projects')->name('console.projects');
// W11f/W11g: must come before /projects/{slug}
Route::inertia('/projects/new', 'console/new-project')->name('console.projects.new');
Route::inertia('/deployments', 'console/deployments')->name('console.deployments');
Route::inertia('/monitoring', 'console/monitoring')->name('console.monitoring');
Route::inertia('/runtimes', 'console/runtimes')->name('console.runtimes');
Route::get('/projects/{slug}', fn (string $slug) => Inertia::render('console/project-overview', ['slug' => $slug]))
    ->where('slug', '[a-z0-9-]+')
    ->name('console.project');
Route::get('/projects/{slug}/deployments', fn (string $slug) => Inertia::render('console/project-deployments', ['slug' => $slug]))
    ->where('slug', '[a-z0-9-]+')
    ->name('console.project.deployments');
foreach (['metrics', 'runtimes', 'settings'] as $page) {
    // W14b, W14c, W24
    Route::get("/projects/{slug}/{$page}", fn (string $slug) => Inertia::render("console/project-{$page}", ['slug' => $slug]))
        ->where('slug', '[a-z0-9-]+')
        ->name("console.project.{$page}");
}
Route::get('/projects/{slug}/logs', fn (string $slug) => Inertia::render('console/project-logs', ['slug' => $slug]))
    ->where('slug', '[a-z0-9-]+')
    ->name('console.project.logs');
Route::get('/projects/{slug}/alerts', fn (string $slug) => Inertia::render('console/alerts', ['slug' => $slug]))
    ->where('slug', '[a-z0-9-]+')
    ->name('console.project.alerts');
Route::inertia('/alerts', 'console/alerts')->name('console.alerts');
Route::get('/alerts/{id}', fn (string $id) => Inertia::render('console/incident', ['id' => $id]))
    ->where('id', '[a-z0-9_]+')
    ->name('console.incident');

Route::get('/docs/{slug?}', fn (string $slug = 'your-first-project') => Inertia::render('site/docs', ['slug' => $slug]))
    ->where('slug', '[a-z0-9-]+')
    ->name('docs');

// Info & legal (W19-W22), report form (W25)
Route::inertia('/about', 'site/about')->name('about');
Route::inertia('/brand', 'site/brand')->name('brand');
Route::get('/privacy', fn () => Inertia::render('site/legal', ['page' => 'privacy']))->name('privacy');
Route::get('/terms', fn () => Inertia::render('site/legal', ['page' => 'terms']))->name('terms');
Route::inertia('/report', 'site/report')->name('report');

// W18 workspace settings, W23 account (real data; unverified users allowed)
Route::middleware('auth')->group(function () {
    Route::get('/settings/workspace', [ConsoleSettingsController::class, 'workspace'])->name('console.settings.workspace');
    Route::get('/settings/account', [ConsoleSettingsController::class, 'account'])->name('console.settings.account');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // Fortify home. Verified users land on Projects (W11).
    Route::redirect('dashboard', '/projects')->name('dashboard');
});

require __DIR__.'/settings.php';
