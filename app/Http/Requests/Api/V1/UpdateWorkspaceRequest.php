<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Workspace;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateWorkspaceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $current = Workspace::where('public_id', $this->route('workspace'))->value('id');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            // W18 URL: venn.app/{slug}
            'slug' => [
                'sometimes', 'required', 'string', 'min:3', 'max:40', 'regex:/^[a-z0-9][a-z0-9-]*[a-z0-9]$/',
                Rule::unique('workspaces', 'slug')->ignore($current),
            ],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'slug.regex' => 'Use lowercase letters, numbers and dashes.',
            'slug.unique' => 'That URL is taken. Try another one.',
        ];
    }
}
