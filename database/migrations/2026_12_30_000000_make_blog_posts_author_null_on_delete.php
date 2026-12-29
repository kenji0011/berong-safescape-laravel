<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('blog_posts', function (Blueprint $table) {
            $table->dropForeign(['authorId']);
        });

        Schema::table('blog_posts', function (Blueprint $table) {
            $table->unsignedBigInteger('authorId')->nullable()->change();
            $table->foreign('authorId')
                ->references('id')
                ->on('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('blog_posts', function (Blueprint $table) {
            $table->dropForeign(['authorId']);
        });

        Schema::table('blog_posts', function (Blueprint $table) {
            $table->foreign('authorId')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();
        });
    }
};
