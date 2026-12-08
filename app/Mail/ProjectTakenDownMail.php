<?php

namespace App\Mail;

use App\Http\Requests\Api\V1\StoreReportRequest;
use App\Models\Project;
use App\Models\Report;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the owner their project was suspended after an abuse report. */
class ProjectTakenDownMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Project $project, public Report $report) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "{$this->project->name} was suspended on Venn");
    }

    public function content(): Content
    {
        return new Content(text: 'mail.project-taken-down', with: [
            'reason' => StoreReportRequest::REASONS[$this->report->reason] ?? $this->report->reason,
            'contact' => config('mail.reports_to'),
        ]);
    }
}
