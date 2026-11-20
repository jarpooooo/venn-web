<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => strtolower(trim($this->input('email')))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'string', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($this->user()?->id),
            ],
            // Changing the sign-in email needs the current password (A3).
            'current_password' => [
                Rule::requiredIf(fn () => $this->changesEmail()),
                'nullable',
                'string',
                'current_password:web',
            ],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'email.unique' => 'Another account already uses that email.',
            'current_password.required' => 'Enter your password to change your email.',
            'current_password.current_password' => 'That password is wrong.',
        ];
    }

    private function changesEmail(): bool
    {
        return is_string($this->input('email'))
            && strtolower(trim($this->input('email'))) !== strtolower((string) $this->user()?->email);
    }
}
