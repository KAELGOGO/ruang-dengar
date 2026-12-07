<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

// Runs only when the tests run on Postgres (see README "Deploy"). On SQLite it is skipped.
class SupabaseRlsTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_table_is_hidden_from_the_supabase_data_api(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Postgres only.');
        }

        $open = DB::table('pg_tables')->where('schemaname', 'public')->where('rowsecurity', false)->pluck('tablename');

        $this->assertSame([], $open->all(), 'Tables without RLS are readable through the Data API.');
    }
}
