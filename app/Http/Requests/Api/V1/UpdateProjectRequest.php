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
            // W24 General + Monitoring
            'name' => ['sometimes', 'required', 'string', 'max:100', 'regex:/^[\pL\pN][\pL\pN .\-_]*$/u'],
            'interval_minutes' => ['sometimes', 'integer', 'in:1,5,10,30'],
            'alert_failed_checks' => ['sometimes', 'integer', 'min:1', 'max:10'],
            'paused' => ['sometimes', 'boolean'],
            'branch' => ['sometimes', 'string', 'max:255'],
            'environment' => ['sometimes', 'in:production,staging'],
        ];
    }
}
