<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('operasional_update_posisi_unit')) {
            return;
        }

        $indexName = 'idx_onroad_posisi_nopol_tanggal_jam';

        if (! Schema::hasIndex('operasional_update_posisi_unit', $indexName)) {
            Schema::table('operasional_update_posisi_unit', function (Blueprint $table) use ($indexName) {
                $table->index(['nopol', 'tanggal_jam'], $indexName);
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('operasional_update_posisi_unit')) {
            return;
        }

        $indexName = 'idx_onroad_posisi_nopol_tanggal_jam';

        if (Schema::hasIndex('operasional_update_posisi_unit', $indexName)) {
            Schema::table('operasional_update_posisi_unit', function (Blueprint $table) use ($indexName) {
                $table->dropIndex($indexName);
            });
        }
    }
};
