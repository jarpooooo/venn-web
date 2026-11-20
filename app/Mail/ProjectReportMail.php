<?php

namespace App\Mail;

use App\Http\Requests\Api\V1\StoreReportRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ProjectReportMail extends Mailable
{
    use Queueable, SerializesModels;

    /** @param array{url: string, reason: string, details?: ?string, email?: ?string} $report */
    public function __construct(public string $reportId, public array $report) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "[Report {$this->reportId}] ".StoreReportRequest::REASONS[$this->report['reason']],
            replyTo: ! empty($this->report['email']) ? [new Address($this->report['email'])] : [],
        );
    }

    public function content(): Content
    {
        return new Content(text: 'mail.project-report', with: [
            'reason' => StoreReportRequest::REASONS[$this->report['reason']],
        ]);
    }
}
