<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\Mock;
use Illuminate\Http\JsonResponse;

class RuntimeController extends ApiController
{
    public function __invoke(): JsonResponse
    {
        // TODO(real): read from Vercel project settings.
        return $this->ok(Mock::runtimes());
    }
}
