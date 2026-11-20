<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\Mock;
use Illuminate\Http\JsonResponse;

class MeController extends ApiController
{
    public function __invoke(): JsonResponse
    {
        // TODO(real): $request->user() + current workspace from session.
        return $this->ok([
            'user' => Mock::user(),
            'current_workspace' => Mock::workspaces()[0],
        ]);
    }
}
