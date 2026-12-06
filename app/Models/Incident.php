<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Incident extends Model
{
    use HasPublicId;

    protected static string $publicIdPrefix = 'inc_';

    protected $fillable = [
        'project_id', 'deployment_id', 'title', 'status',
        'started_at', 'acknowledged_at', 'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'acknowledged_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /** @return BelongsTo<Deployment, $this> */
    public function deployment(): BelongsTo
    {
        return $this->belongsTo(Deployment::class);
    }

    /**
     * Only rows of projects the user owns (see Project::scopeOwnedBy).
     *
     * @param  Builder<Incident>  $query
     * @return Builder<Incident>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->whereIn($query->qualifyColumn('project_id'), Project::ownedBy($user)->select('projects.id'));
    }
}
