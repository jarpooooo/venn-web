<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('deployments', function (Blueprint $table) {
            $table->index(['project_id', 'created_at']);
            $table->index(['project_id', 'status']);
        });

        Schema::table('incidents', function (Blueprint $table) {
            $table->index(['project_id', 'status']);
            $table->index(['project_id', 'started_at']);
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->index(['workspace_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('deployments', function (Blueprint $table) {
            $table->dropIndex(['project_id', 'created_at']);
            $table->dropIndex(['project_id', 'status']);
        });

        Schema::table('incidents', function (Blueprint $table) {
            $table->dropIndex(['project_id', 'status']);
            $table->dropIndex(['project_id', 'started_at']);
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->dropIndex(['workspace_id', 'status']);
        });
    }
};
