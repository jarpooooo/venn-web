<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deployment_logs', function (Blueprint $table) {
            $table->id();
            $table->string('public_id', 16)->unique();
            $table->foreignId('deployment_id')->constrained()->cascadeOnDelete();
            $table->enum('level', ['info', 'warn', 'error']);
            $table->text('message');
            $table->timestamp('logged_at');
            $table->timestamps();

            $table->index(['deployment_id', 'logged_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deployment_logs');
    }
};
