New project report {{ $reportId }}

Address: {{ $report['url'] }}
Problem: {{ $reason }}
Reporter email: {{ $report['email'] ?? '(not given)' }}

Details:
{{ $report['details'] ?? '(none)' }}
