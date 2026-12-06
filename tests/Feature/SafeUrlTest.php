<?php

use App\Actions\Monitoring\RunCheck;
use App\Exceptions\UnsafeUrl;
use App\Models\Project;
use App\Support\SafeUrl;
use Illuminate\Support\Facades\Http;

afterEach(fn () => SafeUrl::resolveUsing(null));

it('rejects private, local and reserved addresses', function (string $url) {
    expect(SafeUrl::inspect($url)['ok'])->toBeFalse();
})->with([
    'http://127.0.0.1', 'http://10.1.2.3', 'http://192.168.1.20:3000', 'http://172.16.0.1',
    'http://169.254.169.254/latest/meta-data', 'http://[::1]/', 'http://0.0.0.0',
    'http://localhost:8000', 'http://printer.local', 'ftp://93.184.216.34', 'not a url',
]);

it('rejects a host whose DNS points at a private address', function () {
    SafeUrl::resolveUsing(fn (string $host) => ['10.0.0.5']);

    expect(SafeUrl::inspect('https://evil.example')['ok'])->toBeFalse();
});

it('rejects a host when any of its addresses is private', function () {
    SafeUrl::resolveUsing(fn (string $host) => ['93.184.216.34', '127.0.0.1']);

    expect(SafeUrl::inspect('https://mixed.example')['ok'])->toBeFalse();
});

it('pins the checked IP so curl cannot resolve the host again', function () {
    SafeUrl::resolveUsing(fn (string $host) => ['93.184.216.34']);

    $target = SafeUrl::inspect('https://site.example/health');

    expect($target['ok'])->toBeTrue()
        ->and(SafeUrl::pinnedOptions($target))->toBe([
            'curl' => [CURLOPT_RESOLVE => ['site.example:443:93.184.216.34']],
        ]);
});

it('resolves DNS once per request (no second lookup to rebind)', function () {
    $calls = 0;
    // A rebinding attacker answers public first, private afterwards.
    SafeUrl::resolveUsing(function (string $host) use (&$calls) {
        $calls++;

        return $calls === 1 ? ['93.184.216.34'] : ['127.0.0.1'];
    });
    Http::fake(['*' => Http::response('ok', 200)]);

    $response = SafeUrl::get('https://rebind.example', 5);

    expect($response->status())->toBe(200)->and($calls)->toBe(1);
});

it('refuses to send a request to an unsafe address', function () {
    SafeUrl::resolveUsing(fn (string $host) => ['192.168.0.10']);
    Http::fake();

    expect(fn () => SafeUrl::get('https://inside.example', 5))->toThrow(UnsafeUrl::class);
    Http::assertNothingSent();
});

it('records a blocked address as a failed check, without a request', function () {
    SafeUrl::resolveUsing(fn (string $host) => ['169.254.169.254']);
    Http::fake();
    $project = Project::factory()->create(['url' => 'https://metadata.example']);

    $check = app(RunCheck::class)($project);

    expect($check->ok)->toBeFalse()->and($check->error)->toBe(SafeUrl::PRIVATE_MESSAGE);
    Http::assertNothingSent();
});
