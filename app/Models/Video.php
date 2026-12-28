<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Video extends Model
{
    protected $guarded = [];
    protected $table = 'videos';

    public static function clearCache(): void
    {
        foreach (['kids', 'adult', 'professional'] as $cat) {
            Cache::forget("videos_active_{$cat}");
        }
    }

    protected static function booted(): void
    {
        static::saved(fn () => self::clearCache());
        static::deleted(fn () => self::clearCache());
    }
}
