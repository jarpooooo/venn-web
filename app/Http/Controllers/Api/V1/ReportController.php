<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreReportRequest;
use App\Mail\ProjectReportMail;
use App\Models\Deployment;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** W25: public abuse report. Saved, then mailed to the Venn team inbox. */
class ReportController extends ApiController
{
    public function store(StoreReportRequest $request): JsonResponse
    {
        $data = $request->validated();
        $host = parse_url($data['url'], PHP_URL_HOST) ?: '';
        $projectId = Deployment::where('url', 'like', '%://'.$host.'%')->value('project_id');

        $report = Report::create([...$data, 'project_id' => $projectId]);
        $id = $report->public_id;

        try {
            Mail::to(config('mail.reports_to'))->send(new ProjectReportMail($id, $data));
        } catch (Throwable $e) {
            Log::error('Project report mail failed', ['report' => $id, 'error' => $e->getMessage()]);

            return response()->json([
                'message' => "We couldn't send your report. Try again in a moment.",
                'errors' => (object) [],
            ], 503);
        }

        return $this->ok(['id' => $id, 'status' => 'received'], status: 201);
    }
}
