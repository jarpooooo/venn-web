<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Workspace extends Model
{
    use HasPublicId;

    protected static string $publicIdPrefix = 'wsp_';

    protected $fillable = ['owner_id', 'type', 'name', 'slug'];

    /** @return BelongsTo<User, $this> */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /** @return HasMany<Project, $this> */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }

    /** @return HasManyThrough<Deployment, Project, $this> */
    public function deployments(): HasManyThrough
    {
        return $this->hasManyThrough(Deployment::class, Project::class);
    }

    /** @return HasManyThrough<Incident, Project, $this> */
    public function incidents(): HasManyThrough
    {
        return $this->hasManyThrough(Incident::class, Project::class);
    }
}
