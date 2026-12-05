<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateAlertRuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'failed_checks_threshold' => ['required', 'integer', 'min:1', 'max:10'],
            'interval_minutes' => ['sometimes', 'integer', 'in:1,5,10,30'],
        ];
    }
}
