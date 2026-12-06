<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Database\Factories\DeploymentFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Deployment extends Model
{
    /** @use HasFactory<DeploymentFactory> */
    use HasFactory, HasPublicId;

    protected static string $publicIdPrefix = 'dpl_';

    protected $fillable = [
        'project_id', 'environment', 'branch', 'commit_sha', 'status',
        'vercel_deployment_id', 'url', 'triggered_by', 'started_at',
        'finished_at', 'rolled_back_from_id',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /** @return BelongsTo<User, $this> */
    public function triggeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by');
    }

    /** @return HasMany<DeploymentLog, $this> */
    public function logs(): HasMany
    {
        return $this->hasMany(DeploymentLog::class);
    }

    /** @return HasMany<Incident, $this> */
    public function incidents(): HasMany
    {
        return $this->hasMany(Incident::class);
    }

    /** The deployment this one rolled back from. @return BelongsTo<Deployment, $this> */
    public function rolledBackFrom(): BelongsTo
    {
        return $this->belongsTo(self::class, 'rolled_back_from_id');
    }

    /** @return HasMany<Deployment, $this> */
    public function rollbacks(): HasMany
    {
        return $this->hasMany(self::class, 'rolled_back_from_id');
    }

    /**
     * Only rows of projects the user owns (see Project::scopeOwnedBy).
     *
     * @param  Builder<Deployment>  $query
     * @return Builder<Deployment>
     */
    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->whereIn($query->qualifyColumn('project_id'), Project::ownedBy($user)->select('projects.id'));
    }
}
