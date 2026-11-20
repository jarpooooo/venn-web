<?php

namespace App\Http\Requests\Api\V1;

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
            'name' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9][a-z0-9-]*$/'],
            'url' => ['required_if:source,url', 'nullable', 'url:http,https', 'max:2048'],
            'interval_minutes' => ['required_if:source,url', 'nullable', 'integer', 'in:1,5,10,30'],
            'repo' => ['required_if:source,github', 'nullable', 'string', 'max:200', 'regex:#^[\w.-]+/[\w.-]+$#'],
            'branch' => ['required_if:source,github', 'nullable', 'string', 'max:255'],
            'environment' => ['nullable', 'in:production,staging'],
        ];
    }
}
