<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Auth\IssueVerificationCode;
use App\Actions\Deploy\RemoveVercelProjects;
use App\Http\Requests\Api\V1\DeleteAccountRequest;
use App\Http\Requests\Api\V1\UpdateAccountRequest;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/** Real: W23 Account. */
class AccountSettingsController extends ApiController
{
    public function show(Request $request): JsonResponse
    {
        return $this->ok($this->payload($request->user()));
    }

    public function update(UpdateAccountRequest $request, IssueVerificationCode $issue): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->fill($request->validated());
        $emailChanged = $user->isDirty('email');

        if ($emailChanged) {
            // "Changing your email sends a new code to it."
            $user->email_verified_at = null;
        }

        $user->save();
        $sent = $emailChanged ? $issue($user) : null;

        return $this->ok($this->payload($user), array_filter([
            'next' => $emailChanged ? 'verify_email' : null,
            'mail_failed' => $sent === false ? true : null,
        ]));
    }

    /** W23b: type your email to confirm. Removes the user, workspaces, projects (FK cascade). */
    public function destroy(DeleteAccountRequest $request, RemoveVercelProjects $removeVercel): JsonResponse
    {
        $user = $request->user();
        $removeVercel(Project::ownedBy($user)->get());

        Auth::guard('web')->logout();

        DB::transaction(function () use ($user) {
            DB::table(config('session.table', 'sessions'))->where('user_id', $user->id)->delete();
            $user->delete();
        });

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return $this->noContent();
    }

    /** @return array<string, mixed> */
    private function payload(User $user): array
    {
        return [
            ...MeController::userPayload($user),
            'password_set' => $user->password !== null,
            'password_changed_at' => $user->updated_at?->toIso8601ZuluString(),
            // TODO(real): GitHub OAuth is still a placeholder.
            'github' => ['connected' => $user->github_id !== null, 'username' => $user->github_username],
        ];
    }
}
