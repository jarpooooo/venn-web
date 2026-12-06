<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MeController extends ApiController
{
    public function __invoke(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $workspace = $user->currentWorkspace();

        return $this->ok([
            'user' => self::userPayload($user),
            'current_workspace' => $workspace ? self::workspacePayload($workspace) : null,
        ]);
    }

    /** @return array<string, mixed> */
    public static function userPayload(User $user): array
    {
        return [
            'id' => $user->public_id,
            'name' => $user->name,
            'email' => $user->email,
            'email_verified' => $user->hasVerifiedEmail(),
            'email_verified_at' => $user->email_verified_at?->toIso8601ZuluString(),
            'created_at' => $user->created_at?->toIso8601ZuluString(),
        ];
    }

    /** @return array<string, mixed> */
    /** Switch the workspace the dashboard shows. */
    public function switchWorkspace(Request $request): JsonResponse
    {
        $id = $request->validate(['workspace' => ['required', 'string']])['workspace'];
        $workspace = $request->user()->workspaces()->where('public_id', $id)->firstOr(fn () => abort(404, 'Not found.'));

        $request->user()->update(['current_workspace_id' => $workspace->id]);

        return $this->ok(self::workspacePayload($workspace));
    }

    public static function workspacePayload(Workspace $workspace): array
    {
        return [
            'id' => $workspace->public_id,
            'type' => $workspace->type,
            'name' => $workspace->name,
            'slug' => $workspace->slug,
            'created_at' => $workspace->created_at?->toIso8601ZuluString(),
        ];
    }
}
