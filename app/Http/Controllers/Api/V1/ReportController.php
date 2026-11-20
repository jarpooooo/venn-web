<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreReportRequest;
use App\Mail\ProjectReportMail;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

/** W25: public abuse report. Sent to the Venn team inbox; no table yet. */
class ReportController extends ApiController
{
    public function store(StoreReportRequest $request): JsonResponse
    {
        $id = 'rpt_'.Str::lower(Str::random(8));
        $data = $request->validated();

        try {
            Mail::to(config('mail.reports_to'))->send(new ProjectReportMail($id, $data));
        } catch (Throwable $e) {
            Log::error('Project report mail failed', ['report' => $id, 'error' => $e->getMessage()]);

            return response()->json([
                'message' => "We couldn't send your report. Try again in a moment.",
                'errors' => (object) [],
            ], 503);
        }

        // TODO(real): store reports and link them to the project for review (W12c suspend).
        return $this->ok(['id' => $id, 'status' => 'received'], status: 201);
    }
}
