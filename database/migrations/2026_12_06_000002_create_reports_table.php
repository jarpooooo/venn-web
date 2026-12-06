<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->string('public_id', 20)->unique();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('url', 2048);
            $table->string('reason', 20);
            $table->text('details')->nullable();
            $table->string('email')->nullable();
            $table->string('status', 20)->default('received');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
