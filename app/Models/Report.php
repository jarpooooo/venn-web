<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A public abuse report about a Venn project address (W25). */
class Report extends Model
{
    use HasPublicId;

    protected static string $publicIdPrefix = 'rpt_';

    protected $fillable = ['project_id', 'url', 'reason', 'details', 'email', 'status'];

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
