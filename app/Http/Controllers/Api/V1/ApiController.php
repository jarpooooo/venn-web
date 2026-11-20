<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

abstract class ApiController extends Controller
{
    protected function ok(mixed $data, array $meta = [], int $status = 200): JsonResponse
    {
        return response()->json(['data' => $data, 'meta' => (object) $meta], $status);
    }

    /** Paginate a mock array. TODO(real): use Eloquent paginate(). */
    protected function paginated(array $items, int $perPage = 20): JsonResponse
    {
        $page = max(1, (int) request('page', 1));
        $perPage = min(100, max(1, (int) request('per_page', $perPage)));

        return $this->ok(
            array_values(array_slice($items, ($page - 1) * $perPage, $perPage)),
            ['page' => $page, 'per_page' => $perPage, 'total' => count($items)],
        );
    }

    protected function noContent(): JsonResponse
    {
        return response()->json(null, 204);
    }

    protected function findOr404(?array $item): array
    {
        abort_if($item === null, 404, 'Not found.');

        return $item;
    }
}
