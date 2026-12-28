<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class BlogPost extends Model
{
    protected $guarded = [];
    protected $table = 'blog_posts';

    public static function clearCache(): void
    {
        Cache::forget('adult_blogs_published_12');
        Cache::forget('adult_blogs_published_20');
    }

    protected static function booted(): void
    {
        static::saved(fn () => self::clearCache());
        static::deleted(fn () => self::clearCache());
    }

    public function author() { return $this->belongsTo(User::class, 'authorId'); }
}
