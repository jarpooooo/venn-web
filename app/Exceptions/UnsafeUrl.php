<?php

namespace App\Exceptions;

use RuntimeException;

/** UrlSafetyGuard refused an address (private, local, reserved or not resolvable). */
class UnsafeUrl extends RuntimeException {}
