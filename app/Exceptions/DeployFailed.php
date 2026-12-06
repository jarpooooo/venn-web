<?php

namespace App\Exceptions;

use RuntimeException;

/** A deploy step failed in a way the user can read (shown in the deploy log). */
class DeployFailed extends RuntimeException {}
