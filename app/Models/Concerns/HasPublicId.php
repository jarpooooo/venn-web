<?php

namespace App\Models\Concerns;

use Illuminate\Support\Str;

/**
 * Fills `public_id` (prefix + random lowercase alnum) on create and binds routes by it.
 * Models set: protected static string $publicIdPrefix = 'prj_';
 */
trait HasPublicId
{
    public static function bootHasPublicId(): void
    {
        static::creating(function ($model) {
            if (empty($model->public_id)) {
                $model->public_id = static::newPublicId();
            }
        });
    }

    public static function newPublicId(): string
    {
        do {
            $id = static::$publicIdPrefix.Str::lower(Str::random(random_int(6, 10)));
        } while (static::query()->where('public_id', $id)->exists());

        return $id;
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }
}
