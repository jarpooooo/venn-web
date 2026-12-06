<?php

namespace App\Support;

/** Reads the Node version a repo asks for in package.json "engines". Vercel honours that field, not .nvmrc. */
class NodeRuntime
{
    /** Versions Vercel builds with. Anything newer or older falls back to its default. */
    private const SUPPORTED = [18, 20, 22, 24];

    /** "20.x", "18.x" or null when package.json says nothing usable. */
    public static function fromPackageJson(?string $json): ?string
    {
        $engines = $json ? (json_decode($json, true)['engines']['node'] ?? null) : null;

        if (! is_string($engines) || ! preg_match('/(\d{1,2})/', $engines, $m)) {
            return null;
        }

        $major = (int) $m[1];

        // A range like ">=18" lets Vercel pick; an exact "20" or "20.x" pins it.
        return in_array($major, self::SUPPORTED, true) ? $major.'.x' : null;
    }
}
