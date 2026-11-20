<?php

use App\Models\User;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Mail;

it('shows the signed-in user and workspace, not mock data', function () {
    Mail::fake();

    $this->post(route('register.store'), [
        'name' => 'Budi',
        'email' => 'budi@venn.dev',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $user = User::where('email', 'budi@venn.dev')->sole();

    $this->actingAs($user)->get('/projects')->assertInertia(fn ($page) => $page
        ->where('auth.user.name', 'Budi')
        ->where('auth.user.email', 'budi@venn.dev')
        ->where('auth.workspace.slug', 'budi')
        ->missing('auth.user.password')
    );
});

it('has no mock "Fajar" user left in the frontend', function () {
    $hits = collect(File::allFiles(resource_path('js')))
        ->filter(fn ($file) => preg_match('/fajar/i', $file->getContents()))
        ->map(fn ($file) => $file->getRelativePathname())
        ->values()
        ->all();

    expect($hits)->toBe([]);
});
