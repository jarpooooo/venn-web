<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('public_id', 16)->unique();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->enum('source', ['github', 'url']);
            $table->string('name');
            $table->string('url', 2048)->nullable();
            $table->unsignedTinyInteger('interval_minutes')->default(5);
            $table->enum('status', ['healthy', 'degraded', 'down', 'building'])->default('healthy');
            $table->string('repo_full_name')->nullable();
            $table->string('branch')->nullable();
            $table->enum('environment', ['production', 'staging'])->nullable();
            $table->string('vercel_project_id')->nullable();
            $table->unsignedTinyInteger('alert_failed_checks')->default(3);
            $table->timestamp('last_check_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
