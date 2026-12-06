<?php

use App\Http\Controllers\Settings\PasswordController;
use App\Http\Controllers\Settings\ProfileController;
use Illuminate\Support\Facades\Route;

// The starter-kit settings pages are gone; old links land on the Venn account page (W23).
Route::middleware(['auth'])->group(function () {
    Route::redirect('settings', '/settings/account');
    Route::redirect('settings/profile', '/settings/account')->name('profile.edit');
    Route::redirect('settings/security', '/settings/password');
    Route::redirect('settings/appearance', '/settings/account');

    Route::patch('settings/profile', [ProfileController::class, 'update'])->middleware('throttle:5,1')->name('profile.update');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // W23e Venn change password
    Route::put('settings/password', [PasswordController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');
});
