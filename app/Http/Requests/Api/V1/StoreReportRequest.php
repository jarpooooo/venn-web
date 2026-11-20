<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class StoreReportRequest extends FormRequest
{
    public const REASONS = [
        'phishing' => 'Phishing or impersonation',
        'malware' => 'Malware or harmful download',
        'spam' => 'Spam or scam',
        'attack' => 'Attacks other systems',
        'illegal' => 'Illegal or harmful content',
        'other' => 'Something else',
    ];

    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'url' => ['required', 'url:http,https', 'max:2048'],
            'reason' => ['required', 'in:'.implode(',', array_keys(self::REASONS))],
            'details' => ['nullable', 'string', 'max:2000'],
            'email' => ['nullable', 'email', 'max:255'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'url.required' => 'Enter the project address.',
            'url.url' => 'Enter a full address, like https://name.vercel.app.',
        ];
    }
}
