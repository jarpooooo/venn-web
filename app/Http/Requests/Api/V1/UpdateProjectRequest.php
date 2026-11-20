<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:100', 'regex:/^[a-z0-9][a-z0-9-]*$/'],
            'interval_minutes' => ['sometimes', 'integer', 'in:1,5,10,30'],
            'branch' => ['sometimes', 'string', 'max:255'],
            'environment' => ['sometimes', 'in:production,staging'],
        ];
    }
}
