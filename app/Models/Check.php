<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Check extends Model
{
    use HasPublicId;

    protected static string $publicIdPrefix = 'chk_';

    protected $fillable = ['project_id', 'ok', 'status_code', 'response_ms', 'error', 'checked_at'];

    protected function casts(): array
    {
        return [
            'ok' => 'boolean',
            'status_code' => 'integer',
            'response_ms' => 'integer',
            'checked_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
