<?php

namespace App\Mail;

use App\Models\Incident;
use App\Models\Project;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class IncidentOpenedMail extends Mailable
{
    use SerializesModels;

    public function __construct(public Incident $incident, public Project $project) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "{$this->project->name} is down");
    }

    public function content(): Content
    {
        return new Content(text: 'mail.incident-opened', with: [
            'link' => url('/alerts/'.$this->incident->public_id),
            'failed' => $this->project->alert_failed_checks,
            'error' => $this->project->checks()->latest('checked_at')->latest('id')->value('error'),
        ]);
    }
}
