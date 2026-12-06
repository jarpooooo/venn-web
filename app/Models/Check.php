<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Check extends Model
{
    use HasPublicId, MassPrunable;

    /** The longest chart range is 30 days; keep a few more, drop the rest. */
    public const KEEP_DAYS = 35;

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

    /** @return Builder<Check> */
    public function prunable(): Builder
    {
        return static::where('checked_at', '<', now()->subDays(self::KEEP_DAYS));
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Only rows of projects the user owns (see Project::scopeOwnedBy).
     *
     * @param  Builder<Check>  $query
     * @return Builder<Check>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->whereIn($query->qualifyColumn('project_id'), Project::ownedBy($user)->select('projects.id'));
    }
}
