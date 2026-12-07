<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Supabase publishes every table in "public" through its Data API (the public anon key).
// RLS with no policies hides them there. Laravel connects as the tables' owner, which RLS does not restrict.
// shortcut: covers the tables that exist now; a later migration that creates a table must enable RLS too
// (tests/Feature/SupabaseRlsTest.php catches a forgotten one when the tests run on Postgres).
return new class extends Migration
{
    public function up(): void
    {
        $this->setRowLevelSecurity('enable');
    }

    public function down(): void
    {
        $this->setRowLevelSecurity('disable');
    }

    private function setRowLevelSecurity(string $action): void
    {
        // SQLite (local and tests) has neither RLS nor a Data API.
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        foreach (DB::select("select tablename from pg_tables where schemaname = 'public'") as $table) {
            DB::statement("alter table \"{$table->tablename}\" {$action} row level security");
        }
    }
};
