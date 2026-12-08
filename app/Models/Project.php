<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use HasFactory, HasPublicId, SoftDeletes;

    protected static string $publicIdPrefix = 'prj_';

    protected $fillable = [
        'workspace_id', 'source', 'name', 'url', 'interval_minutes', 'status',
        'repo_full_name', 'branch', 'environment', 'vercel_project_id', 'node_version',
        'alert_failed_checks', 'last_check_at', 'monitoring_paused_at', 'suspended_at',
    ];

    protected function casts(): array
    {
        return [
            'interval_minutes' => 'integer',
            'alert_failed_checks' => 'integer',
            'last_check_at' => 'datetime',
            'monitoring_paused_at' => 'datetime',
            'suspended_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Workspace, $this> */
    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    /** @return HasMany<Check, $this> */
    public function checks(): HasMany
    {
        return $this->hasMany(Check::class);
    }

    /** @return HasMany<Incident, $this> */
    public function incidents(): HasMany
    {
        return $this->hasMany(Incident::class);
    }

    /** @return HasMany<Deployment, $this> */
    public function deployments(): HasMany
    {
        return $this->hasMany(Deployment::class);
    }

    /** The newest deploy that went live: what visitors get now. @return HasOne<Deployment, $this> */
    public function liveDeployment(): HasOne
    {
        return $this->hasOne(Deployment::class)->ofMany(['id' => 'max'], fn ($q) => $q->where('status', 'ready'));
    }

    /** @return HasOne<Deployment, $this> */
    public function latestDeployment(): HasOne
    {
        return $this->hasOne(Deployment::class)->latestOfMany('started_at');
    }

    /**
     * Only projects in workspaces the user owns. Use for every lookup by id
     * so other users get a 404, not a 403.
     *
     * @param  Builder<Project>  $query
     * @return Builder<Project>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->whereHas('workspace', fn (Builder $w) => $w->where('owner_id', $user->id));
    }
}
