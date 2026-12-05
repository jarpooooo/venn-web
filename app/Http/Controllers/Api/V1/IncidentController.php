<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\CheckResource;
use App\Http\Resources\DeploymentResource;
use App\Http\Resources\IncidentResource;
use App\Models\Incident;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Real: incidents of the user's projects. TODO(real): opened by the monitor after N failed checks. */
class IncidentController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->validate(['status' => ['nullable', 'in:open,resolved']])['status'] ?? null;

        $items = Incident::ownedBy($request->user())
            ->with(['project', 'deployment'])
            ->when($status === 'open', fn ($q) => $q->where('status', '!=', 'resolved'))
            ->when($status === 'resolved', fn ($q) => $q->where('status', 'resolved'))
            ->latest('started_at')
            ->get();

        return $this->paginated(IncidentResource::collection($items)->resolve($request));
    }

    public function show(Request $request, string $incident): JsonResponse
    {
        $model = $this->owned($request, $incident);

        return $this->ok([
            ...(new IncidentResource($model))->resolve($request),
            'failed_checks' => CheckResource::collection(
                $model->project->checks()->where('ok', false)->where('checked_at', '>=', $model->started_at)->latest('checked_at')->limit(10)->get()
            )->resolve($request),
            'linked_deployment' => $model->deployment ? (new DeploymentResource($model->deployment))->resolve($request) : null,
        ]);
    }

    public function acknowledge(Request $request, string $incident): JsonResponse
    {
        $model = $this->owned($request, $incident);

        if ($model->status === 'open') {
            $model->update(['status' => 'acknowledged', 'acknowledged_at' => now()]);
        }

        return $this->ok((new IncidentResource($model))->resolve($request));
    }

    public function resolve(Request $request, string $incident): JsonResponse
    {
        $model = $this->owned($request, $incident);
        $model->update(['status' => 'resolved', 'resolved_at' => $model->resolved_at ?? now()]);

        return $this->ok((new IncidentResource($model))->resolve($request));
    }

    private function owned(Request $request, string $publicId): Incident
    {
        return Incident::ownedBy($request->user())->with(['project', 'deployment'])
            ->where('public_id', $publicId)->firstOr(fn () => abort(404, 'Not found.'));
    }
}
