<?php

namespace App\Http\Requests\Api\V1;

use App\Rules\PublicUrl;
use App\Rules\RespondingUrl;
use Illuminate\Foundation\Http\FormRequest;

class StoreProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'source' => ['required', 'in:github,url'],
            // Display name, e.g. "Kampus website" (W11g). Slug is derived.
            'name' => ['required', 'string', 'max:100', 'regex:/^[\pL\pN][\pL\pN .\-_]*$/u'],
            'url' => [
                'required_if:source,url', 'nullable', 'bail', 'url:http,https', 'max:2048',
                new PublicUrl, new RespondingUrl,
            ],
            'interval_minutes' => ['required_if:source,url', 'nullable', 'integer', 'in:1,5,10,30'],
            'repo' => ['required_if:source,github', 'nullable', 'string', 'max:200', 'regex:#^[\w.-]+/[\w.-]+$#'],
            'branch' => ['required_if:source,github', 'nullable', 'string', 'max:255'],
            'environment' => ['nullable', 'in:production,staging'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'url.required_if' => 'Enter the URL to monitor.',
            'url.url' => 'Enter a full URL, like https://example.com.',
        ];
    }
}
