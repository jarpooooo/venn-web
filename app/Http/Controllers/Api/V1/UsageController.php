<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\WorkspaceLimits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Real: sidebar usage block (W11c+). */
class UsageController extends ApiController
{
    public function __invoke(Request $request, WorkspaceLimits $limits): JsonResponse
    {
        return $this->ok($limits->usage($this->currentWorkspace($request->user())));
    }
}
