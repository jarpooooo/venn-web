<?php

use App\Http\Controllers\Api\V1\AccountSettingsController;
use App\Http\Controllers\Api\V1\AlertRuleController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CheckController;
use App\Http\Controllers\Api\V1\DeploymentController;
use App\Http\Controllers\Api\V1\GithubController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\IncidentController;
use App\Http\Controllers\Api\V1\MeController;
use App\Http\Controllers\Api\V1\MetricController;
use App\Http\Controllers\Api\V1\NotificationSettingsController;
use App\Http\Controllers\Api\V1\ProjectController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\RuntimeController;
use App\Http\Controllers\Api\V1\UsageController;
use App\Http\Controllers\Api\V1\WorkspaceController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.v1.')->group(function () {
    // Public
    Route::get('health', HealthController::class)->name('health');
    Route::post('reports', [ReportController::class, 'store'])->middleware('throttle:5,1')->name('reports.store');

    // Register + login are Fortify routes (POST /register, POST /login); GitHub OAuth is in routes/web.php.

    // Authenticated (Sanctum stateful session)
    Route::middleware('auth:sanctum')->group(function () {
        Route::prefix('auth')->name('auth.')->controller(AuthController::class)->group(function () {
            Route::post('logout', 'logout')->name('logout');
            Route::post('verify-email', 'verifyEmail')->name('verify-email');
            Route::post('resend-code', 'resendCode')->middleware('throttle:1,1')->name('resend-code');
        });

        Route::get('me', MeController::class)->name('me');
        Route::put('me/workspace', [MeController::class, 'switchWorkspace'])->name('me.workspace');

        Route::get('workspaces/{workspace}/export', [WorkspaceController::class, 'export'])->middleware('throttle:5,1')->name('workspaces.export');
        Route::apiResource('workspaces', WorkspaceController::class);

        Route::get('projects/{project}/overview', [ProjectController::class, 'overview'])->name('projects.overview');
        Route::apiResource('projects', ProjectController::class);

        Route::get('github/repos', [GithubController::class, 'repos'])->name('github.repos');
        Route::get('github/repos/{owner}/{repo}/branches', [GithubController::class, 'branches'])->name('github.branches');

        Route::get('deployments', [DeploymentController::class, 'index'])->name('deployments.index');
        Route::get('projects/{project}/deployments', [DeploymentController::class, 'forProject'])->name('projects.deployments.index');
        Route::post('projects/{project}/deployments', [DeploymentController::class, 'store'])->middleware('throttle:10,1')->name('projects.deployments.store');
        Route::get('deployments/{deployment}', [DeploymentController::class, 'show'])->name('deployments.show');
        Route::get('deployments/{deployment}/logs', [DeploymentController::class, 'logs'])->name('deployments.logs');
        Route::post('deployments/{deployment}/cancel', [DeploymentController::class, 'cancel'])->name('deployments.cancel');
        Route::post('deployments/{deployment}/rollback', [DeploymentController::class, 'rollback'])->middleware('throttle:10,1')->name('deployments.rollback');

        Route::get('projects/{project}/checks', [CheckController::class, 'index'])->name('projects.checks.index');
        Route::post('projects/{project}/checks/run', [CheckController::class, 'run'])->middleware('throttle:10,1')->name('projects.checks.run');
        Route::get('projects/{project}/metrics', MetricController::class)->name('projects.metrics');
        Route::get('runtimes', RuntimeController::class)->name('runtimes');
        Route::get('usage', UsageController::class)->name('usage');

        Route::get('incidents', [IncidentController::class, 'index'])->name('incidents.index');
        Route::get('incidents/{incident}', [IncidentController::class, 'show'])->name('incidents.show');
        Route::post('incidents/{incident}/acknowledge', [IncidentController::class, 'acknowledge'])->name('incidents.acknowledge');
        Route::post('incidents/{incident}/resolve', [IncidentController::class, 'resolve'])->name('incidents.resolve');

        Route::get('alert-rules', [AlertRuleController::class, 'show'])->name('alert-rules.show');
        Route::put('alert-rules', [AlertRuleController::class, 'update'])->name('alert-rules.update');
        Route::get('notification-settings', [NotificationSettingsController::class, 'show'])->name('notification-settings.show');
        Route::put('notification-settings', [NotificationSettingsController::class, 'update'])->name('notification-settings.update');

        Route::get('settings/account', [AccountSettingsController::class, 'show'])->name('settings.account.show');
        Route::patch('settings/account', [AccountSettingsController::class, 'update'])->middleware('throttle:5,1')->name('settings.account.update');
        Route::delete('settings/account', [AccountSettingsController::class, 'destroy'])->middleware('throttle:5,1')->name('settings.account.destroy');
    });
});
