<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deployments', function (Blueprint $table) {
            $table->id();
            $table->string('public_id', 16)->unique();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->enum('environment', ['production', 'staging']);
            $table->string('branch');
            $table->string('commit_sha', 40)->nullable();
            $table->enum('status', ['queued', 'building', 'ready', 'failed', 'rolled_back']);
            $table->string('vercel_deployment_id')->nullable();
            $table->string('url', 2048)->nullable();
            $table->foreignId('triggered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('started_at');
            $table->timestamp('finished_at')->nullable();
            $table->foreignId('rolled_back_from_id')->nullable()->constrained('deployments')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deployments');
    }
};
