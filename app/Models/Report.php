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

    /** @var list<string> */
    public const STATUSES = ['received', 'in_review', 'dismissed', 'taken_down'];

    protected $fillable = ['project_id', 'url', 'reason', 'details', 'email', 'status', 'review_note', 'reviewed_at'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['reviewed_at' => 'datetime'];
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
