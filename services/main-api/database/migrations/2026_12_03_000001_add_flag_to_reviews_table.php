<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            // null = not checked yet, true = a moderator should look at it, false = checked and fine
            $table->boolean('flagged')->nullable()->after('sentiment_score');
            $table->string('flag_reason', 120)->nullable()->after('flagged');
        });

        // Reviews written before flagging existed count as checked and fine.
        DB::table('reviews')->update(['flagged' => false]);
    }

    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            $table->dropColumn(['flagged', 'flag_reason']);
        });
    }
};
