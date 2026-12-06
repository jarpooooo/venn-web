<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Workspace;
use App\Services\GitHub;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * GitHub OAuth. Guests sign in or sign up; a signed-in user connects GitHub.
 * An existing account is only linked through a GitHub email that GitHub says is verified.
 */
class GithubController extends Controller
{
    public function redirect(Request $request, GitHub $github): RedirectResponse
    {
        if (! $github->configured()) {
            return redirect($this->back($request, 'unavailable'));
        }

        $state = Str::random(40);
        $request->session()->put('github_state', $state);

        return redirect()->away($github->authorizeUrl($state));
    }

    public function callback(Request $request, GitHub $github): RedirectResponse
    {
        $expected = (string) $request->session()->pull('github_state');
        $code = (string) $request->query('code');

        if ($expected === '' || $code === '' || ! hash_equals($expected, (string) $request->query('state'))) {
            return redirect($this->back($request, 'failed'));
        }

        $profile = $github->userFromCode($code, needEmail: ! $request->user());

        if (! $profile) {
            return redirect($this->back($request, 'failed'));
        }

        return $request->user()
            ? $this->connect($request->user(), $profile)
            : $this->signIn($request, $profile);
    }

    /** @param  array{id: string, login: string, name: ?string, email: ?string}  $profile */
    private function connect(User $user, array $profile): RedirectResponse
    {
        $owner = User::where('github_id', $profile['id'])->first();

        if ($owner && ! $owner->is($user)) {
            return redirect('/settings/account?github=taken');
        }

        $user->forceFill(['github_id' => $profile['id'], 'github_username' => $profile['login']])->save();

        return redirect('/settings/account');
    }

    /** @param  array{id: string, login: string, name: ?string, email: ?string}  $profile */
    private function signIn(Request $request, array $profile): RedirectResponse
    {
        $user = User::where('github_id', $profile['id'])->first();

        if (! $user) {
            if (! $profile['email']) {
                return redirect('/login?github=failed');
            }

            $user = User::where('email', $profile['email'])->first() ?? $this->register($profile);
        }

        $user->forceFill(['github_id' => $profile['id'], 'github_username' => $profile['login']]);

        if ($profile['email'] && $profile['email'] === $user->email && ! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        $user->save();

        Auth::login($user, remember: true);
        $request->session()->regenerate();

        return redirect('/workspace');
    }

    /** @param  array{id: string, login: string, name: ?string, email: ?string}  $profile */
    private function register(array $profile): User
    {
        return DB::transaction(function () use ($profile) {
            $name = $profile['name'] ?: $profile['login'];
            $user = User::create(['name' => $name, 'email' => $profile['email']]);
            $user->forceFill(['email_verified_at' => now()])->save();

            $user->workspaces()->create([
                'type' => 'personal', 'name' => $name, 'slug' => Workspace::uniqueSlug($name),
            ]);
            $user->notificationSetting()->create(['in_app' => true, 'email' => true]);

            return $user;
        });
    }

    private function back(Request $request, string $reason): string
    {
        return ($request->user() ? '/settings/account' : '/login').'?github='.$reason;
    }
}
