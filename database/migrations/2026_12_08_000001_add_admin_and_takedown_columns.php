<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_admin')->default(false)->after('email');
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->timestamp('suspended_at')->nullable()->after('monitoring_paused_at');
        });

        Schema::table('reports', function (Blueprint $table) {
            $table->text('review_note')->nullable()->after('status');
            $table->timestamp('reviewed_at')->nullable()->after('review_note');
        });
    }

    public function down(): void
    {
        Schema::table('reports', fn (Blueprint $t) => $t->dropColumn(['review_note', 'reviewed_at']));
        Schema::table('projects', fn (Blueprint $t) => $t->dropColumn('suspended_at'));
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('is_admin'));
    }
};
