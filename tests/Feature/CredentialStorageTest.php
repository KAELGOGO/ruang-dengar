<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

// Production keeps credentials in a private S3 bucket (FILESYSTEM_DISK=s3), so upload and download must follow the default disk.
class CredentialStorageTest extends TestCase
{
    use RefreshDatabase;

    public function test_upload_and_admin_download_use_the_default_disk(): void
    {
        config(['filesystems.default' => 's3']);
        Storage::fake('s3');
        Storage::fake('local');
        $listener = User::factory()->age(21)->listener()->create();

        $this->actingAs($listener)->post('/listener/documents', [
            'document' => UploadedFile::fake()->create('ijazah.pdf', 100, 'application/pdf'),
        ])->assertRedirect();

        $dokumen = $listener->listenerProfile->documents()->first();
        Storage::disk('s3')->assertExists($dokumen->path);
        Storage::disk('local')->assertMissing($dokumen->path);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.documents.show', $dokumen))
            ->assertOk()
            ->assertDownload('ijazah.pdf');
    }
}
