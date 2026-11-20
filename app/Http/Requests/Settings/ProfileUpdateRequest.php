<?php

namespace App\Http\Requests\Settings;

use App\Concerns\ProfileValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    use ProfileValidationRules;

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        if (config('fortify.lowercase_usernames') && is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower($this->input('email'))]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...$this->profileRules($this->user()->id),
            // Same rule as the Venn account page (A3): a new email needs the password.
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
            'current_password.required' => 'Enter your password to change your email.',
            'current_password.current_password' => 'That password is wrong.',
        ];
    }

    private function changesEmail(): bool
    {
        return is_string($this->input('email'))
            && Str::lower(trim($this->input('email'))) !== Str::lower((string) $this->user()?->email);
    }
}
