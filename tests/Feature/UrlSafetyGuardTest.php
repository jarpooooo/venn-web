<?php

use App\Actions\Monitoring\RunCheck;
use App\Exceptions\UnsafeUrl;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Support\UrlSafetyGuard;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Handler\CurlHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Psr7\Response;
use Illuminate\Support\Facades\Http;

const PRIVATE_MSG = "Private or local addresses can't be monitored.";

afterEach(fn () => UrlSafetyGuard::resolveUsing(null));

function guardOwner(): User
{
    $user = User::factory()->create();
    Workspace::factory()->for($user, 'owner')->create();

    return $user;
}

function addUrl(string $url)
{
    return test()->actingAs(guardOwner())->postJson('/api/v1/projects', [
        'source' => 'url', 'name' => 'site', 'url' => $url, 'interval_minutes' => 5,
    ]);
}

it('rejects private, local, metadata and reserved addresses', function (string $ip) {
    expect(UrlSafetyGuard::inspect("http://{$ip}/")['ok'])->toBeFalse();
})->with([
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.20', '169.254.169.254', '100.64.0.1',
    '0.0.0.0', '[::1]', '[fe80::1]', '[fc00::1]', '[::ffff:127.0.0.1]',
]);

it('only allows http and https on ports 80 and 443', function (string $url) {
    UrlSafetyGuard::resolveUsing(fn () => ['93.184.216.34']);

    expect(UrlSafetyGuard::inspect($url)['ok'])->toBeFalse();
})->with(['ftp://site.example', 'http://site.example:8080', 'https://site.example:22']);

it('rejects a host resolving to 127.0.0.1', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['127.0.0.1']);
    Http::fake();

    addUrl('https://loop.example')->assertUnprocessable()->assertJsonPath('errors.url.0', PRIVATE_MSG);
    Http::assertNothingSent();
});

it('rejects a host resolving to the metadata address', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['169.254.169.254']);
    Http::fake();

    addUrl('https://meta.example')->assertUnprocessable()->assertJsonPath('errors.url.0', PRIVATE_MSG);
    Http::assertNothingSent();
});

it('rejects a host when one of many addresses is private', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['93.184.216.34', '2606:2800::1', '10.0.0.5']);
    Http::fake();

    addUrl('https://mixed.example')->assertUnprocessable()->assertJsonPath('errors.url.0', PRIVATE_MSG);
    Http::assertNothingSent();
});

it('rejects a redirect to a private address', function () {
    UrlSafetyGuard::resolveUsing(fn (string $host) => $host === 'inside.example' ? ['192.168.0.10'] : ['93.184.216.34']);
    Http::fake([
        'outside.example/*' => Http::response('', 302, ['Location' => 'http://inside.example/admin']),
        '*' => Http::response('secret', 200),
    ]);

    addUrl('https://outside.example/')->assertUnprocessable()->assertJsonPath('errors.url.0', PRIVATE_MSG);
    Http::assertSentCount(1);
});

it('stops after 3 redirects', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['93.184.216.34']);
    Http::fake(['*' => Http::response('', 301, ['Location' => '/again'])]);

    expect(fn () => UrlSafetyGuard::fetch('https://loop.example/'))->toThrow(UnsafeUrl::class);
    Http::assertSentCount(4);
});

it('pins the checked IP and caps size with options Guzzle accepts', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['93.184.216.34']);
    $target = UrlSafetyGuard::inspect('https://site.example/health');
    $options = UrlSafetyGuard::requestOptions($target);

    expect($target['ok'])->toBeTrue()
        ->and($options['curl'])->toBe([CURLOPT_RESOLVE => ['site.example:443:93.184.216.34']])
        ->and($options)->toHaveKeys(['on_headers', 'progress'])
        // `stream` would switch Guzzle to a handler that rejects every cURL option.
        ->and($options)->not->toHaveKey('stream');

    $big = new Response(200, ['Content-Length' => (string) (UrlSafetyGuard::MAX_BYTES + 1)]);
    expect(fn () => $options['on_headers']($big))->toThrow(UnsafeUrl::class)
        ->and(fn () => $options['progress'](0, UrlSafetyGuard::MAX_BYTES + 1))->toThrow(UnsafeUrl::class);
});

it('is accepted by the real cURL handler (Http::fake would hide a rejected option)', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['127.0.0.1']);
    $options = UrlSafetyGuard::requestOptions(['host' => 'site.example', 'port' => 1, 'ip' => '127.0.0.1']);
    $client = new Client(['handler' => HandlerStack::create(new CurlHandler), 'timeout' => 2]);

    // Port 1 refuses the connection. A ConnectException means the options passed validation.
    expect(fn () => $client->get('http://site.example:1/', $options))->toThrow(ConnectException::class);
});

it('resolves DNS once per hop, so rebinding cannot win', function () {
    $calls = 0;
    UrlSafetyGuard::resolveUsing(function () use (&$calls) {
        $calls++;

        return $calls === 1 ? ['93.184.216.34'] : ['127.0.0.1'];
    });
    Http::fake(['*' => Http::response('ok', 200)]);

    expect(UrlSafetyGuard::fetch('https://rebind.example')->status())->toBe(200)->and($calls)->toBe(1);
});

it('accepts a normal public URL', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['93.184.216.34']);
    Http::fake(['*' => Http::response('ok', 200)]);

    addUrl('https://public.example')->assertCreated();
});

it('blocks a rebound address at check time, without a request', function () {
    UrlSafetyGuard::resolveUsing(fn () => ['169.254.169.254']);
    Http::fake();
    $project = Project::factory()->create(['url' => 'https://metadata.example']);

    $check = app(RunCheck::class)($project);

    expect($check->ok)->toBeFalse()->and($check->error)->toBe(PRIVATE_MSG);
    Http::assertNothingSent();
});
