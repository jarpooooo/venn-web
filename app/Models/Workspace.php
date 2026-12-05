<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Database\Factories\WorkspaceFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Support\Str;

class Workspace extends Model
{
    /** @use HasFactory<WorkspaceFactory> */
    use HasFactory, HasPublicId;

    protected static string $publicIdPrefix = 'wsp_';

    protected $fillable = ['owner_id', 'type', 'name', 'slug'];

    /** "Raka Pratama" -> "raka-pratama", or "raka-pratama-x7k2" when taken. */
    public static function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'workspace';
        $slug = $base;

        while (static::where('slug', $slug)->exists()) {
            $slug = $base.'-'.Str::lower(Str::random(4));
        }

        return $slug;
    }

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
