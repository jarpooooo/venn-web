<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\Auth\GithubController;
use App\Http\Controllers\ConsoleController;
use App\Http\Controllers\ConsoleSettingsController;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Public website
Route::inertia('/', 'site/landing')->name('home');
Route::inertia('/download', 'site/download')->name('download');
Route::inertia('/changelog', 'site/changelog')->name('changelog');
Route::inertia('/contact', 'site/contact')->name('contact');
Route::get('/docs/{slug?}', fn (string $slug = 'your-first-project') => Inertia::render('site/docs', ['slug' => $slug]))
    ->where('slug', '[a-z0-9-]+')
    ->name('docs');

// Info & legal (W19-W22), report form (W25)
Route::inertia('/about', 'site/about')->name('about');
Route::inertia('/brand', 'site/brand')->name('brand');
Route::get('/privacy', fn () => Inertia::render('site/legal', ['page' => 'privacy']))->name('privacy');
Route::get('/terms', fn () => Inertia::render('site/legal', ['page' => 'terms']))->name('terms');
Route::inertia('/report', 'site/report')->name('report');

// Sign in / sign up / reset / verify are Fortify routes (/login, /register,
// /forgot-password, /reset-password, /email/verify) rendering the Venn pages.
// GitHub OAuth (guests sign in, signed-in users connect)
Route::get('/auth/github/redirect', [GithubController::class, 'redirect'])->name('github.redirect');
Route::get('/auth/github/callback', [GithubController::class, 'callback'])->name('github.callback');

Route::redirect('/signin', '/login')->name('account.signin');
Route::redirect('/signup', '/register')->name('account.signup');
Route::redirect('/verify', '/email/verify')->name('account.verify');

/*
| Dashboard: login required. Guests go to /login and come back afterwards
| (the auth middleware stores the intended URL). Unverified users may look
| around; deploy and GitHub import are blocked in the API instead.
*/
Route::middleware('auth')->group(function () {
    // Onboarding (W09, W10). Users who already have a project skip it.
    Route::get('/workspace', fn (Request $request) => Project::ownedBy($request->user())->exists()
        ? redirect('/projects')
        : Inertia::render('account/workspace'))->name('account.workspace');
    Route::get('/start', fn (Request $request) => Project::ownedBy($request->user())->exists()
        ? redirect('/projects')
        : Inertia::render('account/start'))->name('account.start');

    // Workspace pages (real data)
    Route::get('/projects', [ConsoleController::class, 'projects'])->name('console.projects');
    // W11f/W11g: must come before /projects/{id}
    Route::get('/projects/new', [ConsoleController::class, 'newProject'])->name('console.projects.new');
    Route::get('/deployments', [ConsoleController::class, 'deployments'])->name('console.deployments');
    Route::get('/monitoring', [ConsoleController::class, 'monitoring'])->name('console.monitoring');
    Route::get('/runtimes', [ConsoleController::class, 'runtimes'])->name('console.runtimes');
    Route::get('/alerts', [ConsoleController::class, 'alerts'])->name('console.alerts');
    Route::get('/alerts/{id}', [ConsoleController::class, 'incident'])
        ->where('id', 'inc_[a-z0-9]+')
        ->name('console.incident');

    // Project pages by public id: W12, W13, W14, W14b, W14c, W15, W24
    Route::get('/projects/{id}/{page?}', [ConsoleController::class, 'project'])
        ->where(['id' => 'prj_[a-z0-9]+', 'page' => 'deployments|logs|metrics|runtimes|settings|alerts'])
        ->name('console.project');

    // W18 workspace settings, W23 account (real data)
    Route::get('/settings/workspace', [ConsoleSettingsController::class, 'workspace'])->name('console.settings.workspace');
    Route::get('/settings/account', [ConsoleSettingsController::class, 'account'])->name('console.settings.account');
    // Venn change password (saves through PUT /settings/password from routes/settings.php)
    Route::inertia('/settings/password', 'console/settings-password')->name('console.settings.password');
});

Route::middleware(['auth', 'verified', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::redirect('/', '/admin/users');
    Route::get('/users', [AdminController::class, 'users'])->name('users');
    Route::get('/users/{id}', [AdminController::class, 'user'])->name('user');
    Route::get('/imports', [AdminController::class, 'imports'])->name('imports');
    Route::get('/reports', [AdminController::class, 'reports'])->name('reports');
    Route::get('/reports/{id}', [AdminController::class, 'report'])->name('report');
    Route::post('/reports/{id}/review', [AdminController::class, 'markInReview'])->name('report.review');
    Route::post('/reports/{id}/dismiss', [AdminController::class, 'dismiss'])->name('report.dismiss');
    Route::post('/reports/{id}/take-down', [AdminController::class, 'takeDown'])->name('report.take-down');
    Route::post('/reports/{id}/restore', [AdminController::class, 'restore'])->name('report.restore');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // Fortify home. Verified users land on Projects (W11).
    Route::redirect('dashboard', '/projects')->name('dashboard');
});

require __DIR__.'/settings.php';

Route::get('sitemap.xml', function () {
    $paths = ['/', '/download', '/changelog', '/contact', '/docs', '/about'];
    $xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';

    foreach ($paths as $path) {
        $xml .= '<url><loc>'.e(url($path)).'</loc></url>';
    }

    return response($xml.'</urlset>', 200, ['Content-Type' => 'application/xml']);
})->name('sitemap');
