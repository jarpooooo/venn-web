<?php

namespace App\Models;

use App\Actions\Auth\IssueVerificationCode;
use App\Models\Concerns\HasPublicId;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $public_id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property bool $is_admin
 * @property string|null $password
 * @property string|null $github_id
 * @property string|null $github_username
 * @property string|null $verification_code_hash
 * @property Carbon|null $verification_expires_at
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'github_id', 'github_username', 'verification_code_hash', 'verification_expires_at', 'current_workspace_id'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token', 'verification_code_hash'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasPublicId, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    protected static string $publicIdPrefix = 'usr_';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'is_admin' => 'boolean',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'verification_expires_at' => 'datetime',
        ];
    }

    /** Venn verifies with a 6-digit code, not a signed link (Figma W08). */
    public function sendEmailVerificationNotification(): void
    {
        $sent = app(IssueVerificationCode::class)($this);

        // W08e: the verify page reads (and clears) this flag.
        if (! $sent && app()->bound('session')) {
            session()->put('verification_mail_failed', true);
        }
    }

    /** Projects in the workspaces this user owns. @return HasManyThrough<Project, Workspace, $this> */
    public function projects(): HasManyThrough
    {
        return $this->hasManyThrough(Project::class, Workspace::class, 'owner_id');
    }

    /** @return HasMany<Workspace, $this> */
    public function workspaces(): HasMany
    {
        return $this->hasMany(Workspace::class, 'owner_id');
    }

    /** @return HasMany<Deployment, $this> */
    public function deployments(): HasMany
    {
        return $this->hasMany(Deployment::class, 'triggered_by');
    }

    /**
     * The workspace the sidebar shows: the one the user picked, else the
     * personal one, else the oldest.
     */
    public function currentWorkspace(): ?Workspace
    {
        // Looked up once per request: the shared props, the page and the limits all ask.
        if ($this->resolvedWorkspaceFor !== $this->current_workspace_id || $this->resolvedWorkspace === null) {
            $this->resolvedWorkspaceFor = $this->current_workspace_id;
            $this->resolvedWorkspace = $this->workspaces()
                ->orderByRaw('id = ? desc', [$this->current_workspace_id ?? 0])
                ->orderByRaw("type = 'personal' desc")
                ->oldest('id')
                ->first();
        }

        return $this->resolvedWorkspace;
    }

    private ?Workspace $resolvedWorkspace = null;

    private ?int $resolvedWorkspaceFor = null;

    /** @return HasOne<NotificationSetting, $this> */
    public function notificationSetting(): HasOne
    {
        return $this->hasOne(NotificationSetting::class);
    }
}
