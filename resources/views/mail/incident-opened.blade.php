{{ $project->name }} is down.

The last {{ $failed }} checks in a row failed{{ $error ? " ({$error})" : '' }}.
Venn opened an incident at {{ $incident->started_at->utc()->format('Y-m-d H:i') }} UTC.

See it and act on it: {{ $link }}

You get this email because email alerts are on in your Venn settings.
