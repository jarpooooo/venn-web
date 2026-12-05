<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * A workspace limit was hit (shared Vercel account). Rendered as
 * 422 { message, errors: {}, code } so the UI can show W11h / W13b.
 */
class LimitReached extends RuntimeException
{
    public function __construct(public readonly string $limitCode, string $message)
    {
        parent::__construct($message);
    }

    public static function projects(int $limit): self
    {
        return new self('project_limit', "You're using {$limit} of {$limit} projects. Delete one to add another.");
    }

    public static function deploys(int $limit): self
    {
        return new self('deploy_limit', "You've used {$limit} of {$limit} deploys today. The limit resets at 00:00 UTC.");
    }

    public static function fastChecks(int $limit): self
    {
        return new self('fast_check_limit', "1-minute checks work for {$limit} project at a time. Pick 5 minutes or more.");
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'errors' => (object) [],
            'code' => $this->limitCode,
        ], 422);
    }
}
