<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_local_demo_accounts_use_the_readme_password(): void
    {
        $this->artisan('db:seed')->run();

        $this->assertTrue(Hash::check('password', User::where('email', 'admin@ruangdengar.test')->value('password')));
    }

    public function test_production_seeding_refuses_without_a_demo_password(): void
    {
        $this->app['env'] = 'production';
        config(['app.demo_password' => null]);

        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('DEMO_PASSWORD');
        $this->artisan('db:seed', ['--force' => true])->run();
    }

    public function test_production_demo_accounts_never_keep_the_public_password(): void
    {
        $this->app['env'] = 'production';
        config(['app.demo_password' => 'rahasia-demo-uji']);
        // A real user who happens to use the demo domain must keep their own password.
        $real = User::factory()->create(['email' => 'Asli@RuangDengar.test', 'password' => 'punya-sendiri-123']);

        $this->artisan('db:seed', ['--force' => true])->run();

        $this->assertTrue(Hash::check('punya-sendiri-123', $real->fresh()->password));
        $real->delete(); // keep the loop below to seeded accounts only

        $hashes = User::where('email', 'like', '%@ruangdengar.test')->pluck('password');
        $this->assertNotEmpty($hashes); // otherwise the loop below would pass on an aborted seed
        foreach ($hashes as $hash) {
            $this->assertTrue(Hash::check('rahasia-demo-uji', $hash));
            $this->assertFalse(Hash::check('password', $hash));
        }
    }
}
