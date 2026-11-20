<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\UpdateAccountRequest;
use App\Support\Mock;
use Illuminate\Http\JsonResponse;

class AccountSettingsController extends ApiController
{
    public function show(): JsonResponse
    {
        return $this->ok(Mock::account());
    }

    public function update(UpdateAccountRequest $request): JsonResponse
    {
        // TODO(real): update user, re-verify if email changed.
        return $this->ok(array_merge(Mock::account(), $request->validated()));
    }
}
