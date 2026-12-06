<?php

namespace App\Exceptions;

use RuntimeException;

/** SafeUrl refused an address (private, local, reserved or not resolvable). */
class UnsafeUrl extends RuntimeException {}
