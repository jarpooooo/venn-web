<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class DeleteAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // W23b: "Type you@example.com to confirm"
            'confirm' => ['required', 'string', function (string $attr, mixed $value, \Closure $fail) {
                if (strtolower(trim((string) $value)) !== strtolower((string) $this->user()?->email)) {
                    $fail('Type your email exactly to confirm.');
                }
            }],
        ];
    }
}
