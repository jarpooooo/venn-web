# Venn API v1

Mostly mock API. Endpoints return fake data from `app/Support/Mock.php` (marked `TODO(real)`), except `auth/logout`, `auth/verify-email`, `auth/resend-code` and `me`, which are real. Mock examples were generated from real responses.

## Basics

- Base URL: `/api/v1`
- Auth: Sanctum stateful session (same cookie as the Inertia app). Call `GET /sanctum/csrf-cookie` first, then send `X-XSRF-TOKEN`.
- Send `Accept: application/json`.
- IDs are strings (`prj_a1b2c3`). Times are ISO 8601 UTC.
- Success: `{ "data": ..., "meta": {...} }`. Lists add `meta.page`, `meta.per_page`, `meta.total` (`?page=`, `?per_page=` max 100).
- Errors (401, 404, 422): `{ "message": "...", "errors": {...} }`.
- Long arrays below are cut to 2 items.

## Endpoints

| Method | Path                                           | Auth        |
| ------ | ---------------------------------------------- | ----------- |
| POST   | `/api/v1/auth/logout`                          | yes         |
| POST   | `/api/v1/auth/verify-email`                    | yes         |
| POST   | `/api/v1/auth/resend-code`                     | yes (1/min) |
| GET    | `/api/v1/me`                                   | yes         |
| GET    | `/api/v1/workspaces`                           | yes         |
| POST   | `/api/v1/workspaces`                           | yes         |
| GET    | `/api/v1/workspaces/{id}`                      | yes         |
| PATCH  | `/api/v1/workspaces/{id}`                      | yes         |
| DELETE | `/api/v1/workspaces/{id}`                      | yes         |
| GET    | `/api/v1/workspaces/{id}/export`               | yes (5/min) |
| PUT    | `/api/v1/me/workspace`                         | yes         |
| GET    | `/api/v1/projects?search=&status=`             | yes         |
| POST   | `/api/v1/projects`                             | yes         |
| GET    | `/api/v1/projects/{id}`                        | yes         |
| PATCH  | `/api/v1/projects/{id}`                        | yes         |
| DELETE | `/api/v1/projects/{id}`                        | yes         |
| GET    | `/api/v1/projects/{id}/overview`               | yes         |
| GET    | `/api/v1/github/repos?search=`                 | yes         |
| GET    | `/api/v1/github/repos/{owner}/{repo}/branches` | yes         |
| GET    | `/api/v1/deployments`                          | yes         |
| GET    | `/api/v1/projects/{id}/deployments`            | yes         |
| POST   | `/api/v1/projects/{id}/deployments`            | yes         |
| GET    | `/api/v1/deployments/{id}`                     | yes         |
| GET    | `/api/v1/deployments/{id}/logs?level=error`    | yes         |
| POST   | `/api/v1/deployments/{id}/cancel`              | yes         |
| POST   | `/api/v1/deployments/{id}/rollback`            | yes         |
| GET    | `/api/v1/projects/{id}/checks?range=24h`       | yes         |
| POST   | `/api/v1/projects/{id}/checks/run`             | yes         |
| GET    | `/api/v1/projects/{id}/metrics?range=24h`      | yes         |
| GET    | `/api/v1/runtimes`                             | yes         |
| GET    | `/api/v1/incidents?status=open`                | yes         |
| GET    | `/api/v1/incidents/{id}`                       | yes         |
| POST   | `/api/v1/incidents/{id}/acknowledge`           | yes         |
| POST   | `/api/v1/incidents/{id}/resolve`               | yes         |
| GET    | `/api/v1/alert-rules`                          | yes         |
| PUT    | `/api/v1/alert-rules`                          | yes         |
| GET    | `/api/v1/notification-settings`                | yes         |
| PUT    | `/api/v1/notification-settings`                | yes         |
| GET    | `/api/v1/settings/account`                     | yes         |
| PATCH  | `/api/v1/settings/account`                     | yes         |
| GET    | `/api/v1/health`                               | no          |

## Auth

Register, login and password reset are **Fortify** web routes, not part of `/api/v1`:

| Method | Path        | Body                                                 |
| ------ | ----------- | ---------------------------------------------------- |
| POST   | `/register` | `name`, `email`, `password`, `password_confirmation` |
| POST   | `/login`    | `email`, `password`, `remember?`                     |
| POST   | `/logout`   | (or use `POST /api/v1/auth/logout`)                  |

On register, inside one DB transaction Venn creates the user, a personal workspace (`type=personal`, `name` = user name, unique `slug`) and default notification settings (`in_app=true`, `email=true`). Then Fortify fires `Registered`, which mails a 6-digit code (valid 10 minutes). Only the code's hash is stored. The code never appears in an API response.

### POST /api/v1/auth/logout

Ends the session. Response `204` (no body)

### POST /api/v1/auth/verify-email

Real. Checks the 6-digit code for the logged-in user.

Request:

```json
{
    "code": "482913"
}
```

Response `200`:

```json
{
    "data": {
        "id": "usr_4k9x2mqp",
        "name": "Raka Pratama",
        "email": "raka@venn.dev",
        "email_verified": true,
        "email_verified_at": "2026-11-20T09:31:12Z",
        "created_at": "2026-11-20T09:28:40Z"
    },
    "meta": {
        "next": "workspace"
    }
}
```

Wrong code, response `422`:

```json
{
    "message": "That code is wrong.",
    "errors": {
        "code": ["That code is wrong."]
    }
}
```

Expired code, response `422`:

```json
{
    "message": "That code expired. Request a new one.",
    "errors": {
        "code": ["That code expired. Request a new one."]
    }
}
```

Bad format (not 6 digits) gives `422` with `errors.code`.

### POST /api/v1/auth/resend-code

Real. Makes a new code (old one stops working) and mails it. Throttled to 1 request per minute; extra calls get `429`. Already verified users get `204` with no mail.

Response `204` (no body)

### GitHub sign-in (web routes, not API)

`GET /auth/github/redirect` sends the browser to GitHub with a `state`. `GET /auth/github/callback` checks the state, then signs in or creates the account (guest) or connects GitHub (signed in). It redirects to `/workspace`, or back to `/login?github=failed|unavailable` and `/settings/account?github=taken`. An existing account is linked only through a GitHub email GitHub marks verified.

### GET /api/v1/me

Real. The logged-in user from the database. `id` is the user's `public_id`. Current workspace is the personal one (else the oldest).

Response `200`:

```json
{
    "data": {
        "user": {
            "id": "usr_4k9x2mqp",
            "name": "Raka Pratama",
            "email": "raka@venn.dev",
            "email_verified": false,
            "email_verified_at": null,
            "created_at": "2026-11-20T09:28:40Z"
        },
        "current_workspace": {
            "id": "wsp_7dn2kq0a",
            "type": "personal",
            "name": "Raka Pratama",
            "slug": "raka-pratama",
            "created_at": "2026-11-20T09:28:40Z"
        }
    },
    "meta": {}
}
```

## Workspaces

### GET /api/v1/workspaces

Response `200`:

```json
{
    "data": [
        {
            "id": "wsp_p3n8x1",
            "type": "personal",
            "name": "Raka Pratama",
            "owner_id": "usr_k7d2m9",
            "projects_count": 4,
            "created_at": "2026-11-06T09:30:00Z"
        },
        {
            "id": "wsp_t5q2c8",
            "type": "team",
            "name": "Kelompok 3 Web",
            "owner_id": "usr_k7d2m9",
            "projects_count": 2,
            "created_at": "2026-11-14T09:30:00Z"
        }
    ],
    "meta": {
        "page": 1,
        "per_page": 20,
        "total": 2
    }
}
```

### POST /api/v1/workspaces

`type`: personal | team.

Request:

```json
{
    "type": "team",
    "name": "Kelompok 3 Web"
}
```

Response `201`:

```json
{
    "data": {
        "id": "wsp_n9v4b2",
        "type": "team",
        "name": "Kelompok 3 Web",
        "owner_id": "usr_k7d2m9",
        "projects_count": 0,
        "created_at": "2026-11-20T09:30:00Z"
    },
    "meta": {}
}
```

### GET /api/v1/workspaces/wsp_p3n8x1

Response `200`:

```json
{
    "data": {
        "id": "wsp_p3n8x1",
        "type": "personal",
        "name": "Raka Pratama",
        "owner_id": "usr_k7d2m9",
        "projects_count": 4,
        "created_at": "2026-11-06T09:30:00Z"
    },
    "meta": {}
}
```

### PATCH /api/v1/workspaces/wsp_p3n8x1

Request:

```json
{
    "name": "Raka"
}
```

Response `200`:

```json
{
    "data": {
        "id": "wsp_p3n8x1",
        "type": "personal",
        "name": "Raka",
        "owner_id": "usr_k7d2m9",
        "projects_count": 4,
        "created_at": "2026-11-06T09:30:00Z"
    },
    "meta": {}
}
```

## Projects

### GET /api/v1/projects?search=&status=

`status`: healthy | degraded | down | building.

Response `200`:

```json
{
    "data": [
        {
            "id": "prj_a1b2c3",
            "name": "venn-landing",
            "source": "github",
            "repo": "rakapratama/venn-landing",
            "branch": "main",
            "environment": "production",
            "status": "healthy",
            "url": "https://venn-landing.vercel.app",
            "interval_minutes": 5,
            "last_check_at": "2026-11-20T09:28:00Z",
            "uptime_30d": 99.98,
            "response_time_ms": 182,
            "created_at": "2026-11-07T09:30:00Z"
        },
        {
            "id": "prj_d4e5f6",
            "name": "kasir-app",
            "source": "github",
            "repo": "rakapratama/kasir-app",
            "branch": "main",
            "environment": "production",
            "status": "down",
            "url": "https://kasir-app.vercel.app",
            "interval_minutes": 1,
            "last_check_at": "2026-11-20T09:29:00Z",
            "uptime_30d": 97.41,
            "response_time_ms": null,
            "created_at": "2026-11-10T09:30:00Z"
        }
    ],
    "meta": {
        "page": 1,
        "per_page": 20,
        "total": 4
    }
}
```

### POST /api/v1/projects

`source=github` needs `repo` + `branch`. `source=url` needs `url` + `interval_minutes` (1|5|10|30). Default alert rule: 3 failed checks in a row.

Real checks on `url` (even though the rest is mock): private or local addresses (localhost, 10/8, 172.16/12, 192.168/16, 127/8, link-local, ::1, *.local) fail with 422 "Private or local addresses can't be monitored."; a URL that gives no HTTP answer within 5 s fails with 422 "That URL didn't respond. Check it and try again." `source=github` needs a verified email, else 403 "Verify your email to deploy." `name` is a display name (letters, numbers, spaces, `.-_`).

Request:

```json
{
    "source": "github",
    "name": "tugas-pbw",
    "repo": "rakapratama/tugas-pbw",
    "branch": "main",
    "environment": "production"
}
```

Response `201`:

```json
{
    "data": {
        "id": "prj_m4n5o6",
        "name": "tugas-pbw",
        "source": "github",
        "repo": "rakapratama/tugas-pbw",
        "branch": "main",
        "environment": "production",
        "status": "building",
        "url": "https://tugas-pbw.vercel.app",
        "interval_minutes": 5,
        "last_check_at": null,
        "uptime_30d": null,
        "response_time_ms": null,
        "alert_rule": {
            "failed_checks_threshold": 3,
            "interval_minutes": 5
        },
        "created_at": "2026-11-20T09:30:00Z"
    },
    "meta": {}
}
```

### POST /api/v1/projects

URL source.

Request:

```json
{
    "source": "url",
    "name": "campus-api",
    "url": "https://api.kampus.ac.id/health",
    "interval_minutes": 5
}
```

Response `201`:

```json
{
    "data": {
        "id": "prj_m4n5o6",
        "name": "campus-api",
        "source": "url",
        "repo": null,
        "branch": null,
        "environment": "production",
        "status": "healthy",
        "url": "https://api.kampus.ac.id/health",
        "interval_minutes": 5,
        "last_check_at": null,
        "uptime_30d": null,
        "response_time_ms": null,
        "alert_rule": {
            "failed_checks_threshold": 3,
            "interval_minutes": 5
        },
        "created_at": "2026-11-20T09:30:00Z"
    },
    "meta": {}
}
```

### GET /api/v1/projects/prj_a1b2c3

Response `200`:

```json
{
    "data": {
        "id": "prj_a1b2c3",
        "name": "venn-landing",
        "source": "github",
        "repo": "rakapratama/venn-landing",
        "branch": "main",
        "environment": "production",
        "status": "healthy",
        "url": "https://venn-landing.vercel.app",
        "interval_minutes": 5,
        "last_check_at": "2026-11-20T09:28:00Z",
        "uptime_30d": 99.98,
        "response_time_ms": 182,
        "created_at": "2026-11-07T09:30:00Z",
        "alert_rule": {
            "failed_checks_threshold": 3,
            "interval_minutes": 5
        }
    },
    "meta": {}
}
```

### PATCH /api/v1/projects/prj_a1b2c3

Optional: `name`, `interval_minutes`, `branch`, `environment`.

Request:

```json
{
    "interval_minutes": 10
}
```

Response `200`:

```json
{
    "data": {
        "id": "prj_a1b2c3",
        "name": "venn-landing",
        "source": "github",
        "repo": "rakapratama/venn-landing",
        "branch": "main",
        "environment": "production",
        "status": "healthy",
        "url": "https://venn-landing.vercel.app",
        "interval_minutes": 10,
        "last_check_at": "2026-11-20T09:28:00Z",
        "uptime_30d": 99.98,
        "response_time_ms": 182,
        "created_at": "2026-11-07T09:30:00Z",
        "alert_rule": {
            "failed_checks_threshold": 3,
            "interval_minutes": 5
        }
    },
    "meta": {}
}
```

### DELETE /api/v1/projects/prj_a1b2c3

Response `204` (no body)

### GET /api/v1/projects/prj_d4e5f6/overview

Response `200`:

```json
{
    "data": {
        "project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app",
            "source": "github",
            "repo": "rakapratama/kasir-app",
            "branch": "main",
            "environment": "production",
            "status": "down",
            "url": "https://kasir-app.vercel.app",
            "interval_minutes": 1,
            "last_check_at": "2026-11-20T09:29:00Z",
            "uptime_30d": 97.41,
            "response_time_ms": null,
            "created_at": "2026-11-10T09:30:00Z",
            "alert_rule": {
                "failed_checks_threshold": 3,
                "interval_minutes": 5
            }
        },
        "status": "down",
        "latest_deployment": {
            "id": "dpl_q1w2e3",
            "project": {
                "id": "prj_d4e5f6",
                "name": "kasir-app"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "c92b11f",
                "message": "Update payment form",
                "author": "rakapratama"
            },
            "status": "error",
            "url": "https://kasir-app-c92b11f.vercel.app",
            "duration_seconds": 38,
            "created_at": "2026-11-20T08:48:00Z",
            "ready_at": "2026-11-20T08:48:38Z"
        },
        "uptime": {
            "24h": 100,
            "7d": 99.86,
            "30d": 97.41
        },
        "response_time": {
            "unit": "response_time_ms",
            "points": [
                {
                    "t": "2026-11-19T10:30:00Z",
                    "v": 237.67
                },
                {
                    "t": "2026-11-19T11:30:00Z",
                    "v": 228.82
                }
            ]
        },
        "recent_incidents": [
            {
                "id": "inc_x1y2z3",
                "title": "kasir-app is down",
                "status": "open",
                "severity": "critical",
                "project": {
                    "id": "prj_d4e5f6",
                    "name": "kasir-app"
                },
                "cause": "502 Bad Gateway on 3 checks in a row",
                "started_at": "2026-11-20T08:52:00Z",
                "acknowledged_at": null,
                "resolved_at": null
            }
        ]
    },
    "meta": {}
}
```

## GitHub

### GET /api/v1/github/repos?search=

Real. Public repos of the connected GitHub user (`users.github_username`), newest push first, read from GitHub's public API and cached for 1 minute. `supported` is true for JavaScript/static languages. `meta.connected` is `false` (and `data` empty) when GitHub is not connected.

Response `200`:

```json
{
    "data": [
        {
            "name": "venn-landing",
            "owner": "rakapratama",
            "full_name": "rakapratama/venn-landing",
            "language": "TypeScript",
            "default_branch": "main",
            "updated_at": "2026-11-20T06:30:00Z",
            "supported": true,
            "imported": true
        },
        {
            "name": "kasir-app",
            "owner": "rakapratama",
            "full_name": "rakapratama/kasir-app",
            "language": "JavaScript",
            "default_branch": "main",
            "updated_at": "2026-11-19T07:30:00Z",
            "imported": true
        }
    ],
    "meta": {
        "page": 1,
        "per_page": 20,
        "total": 5
    }
}
```

### GET /api/v1/github/repos/rakapratama/kasir-app/branches

Real. Branches of a public repo, default branch first. `404` when the repo is missing or private.

Response `200`:

```json
{
    "data": [
        { "name": "main", "default": true },
        { "name": "dev", "default": false }
    ],
    "meta": {
        "repo": "rakapratama/kasir-app"
    }
}
```

## Deployments

### GET /api/v1/deployments

All projects.

Response `200`:

```json
{
    "data": [
        {
            "id": "dpl_q1w2e3",
            "project": {
                "id": "prj_d4e5f6",
                "name": "kasir-app"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "c92b11f",
                "message": "Update payment form",
                "author": "rakapratama"
            },
            "status": "error",
            "url": "https://kasir-app-c92b11f.vercel.app",
            "duration_seconds": 38,
            "created_at": "2026-11-20T08:48:00Z",
            "ready_at": "2026-11-20T08:48:38Z"
        },
        {
            "id": "dpl_r4t5y6",
            "project": {
                "id": "prj_g7h8i9",
                "name": "portfolio"
            },
            "environment": "staging",
            "branch": "dev",
            "commit": {
                "sha": "b71e9d0",
                "message": "Add pricing section",
                "author": "rakapratama"
            },
            "status": "building",
            "url": "https://portfolio-b71e9d0.vercel.app",
            "duration_seconds": null,
            "created_at": "2026-11-20T09:24:00Z",
            "ready_at": null
        }
    ],
    "meta": {
        "page": 1,
        "per_page": 20,
        "total": 5
    }
}
```

### GET /api/v1/projects/prj_a1b2c3/deployments

Response `200`:

```json
{
    "data": [
        {
            "id": "dpl_u7i8o9",
            "project": {
                "id": "prj_a1b2c3",
                "name": "venn-landing"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "8f3c2a1",
                "message": "Fix navbar on small screens",
                "author": "rakapratama"
            },
            "status": "ready",
            "url": "https://venn-landing-8f3c2a1.vercel.app",
            "duration_seconds": 41,
            "created_at": "2026-11-20T06:30:00Z",
            "ready_at": "2026-11-20T06:30:41Z"
        },
        {
            "id": "dpl_d3f4g5",
            "project": {
                "id": "prj_a1b2c3",
                "name": "venn-landing"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "1e5f0b2",
                "message": "Hero copy",
                "author": "rakapratama"
            },
            "status": "ready",
            "url": "https://venn-landing-1e5f0b2.vercel.app",
            "duration_seconds": 39,
            "created_at": "2026-11-18T09:30:00Z",
            "ready_at": "2026-11-18T09:30:39Z"
        }
    ],
    "meta": {
        "page": 1,
        "per_page": 20,
        "total": 2
    }
}
```

### POST /api/v1/projects/prj_a1b2c3/deployments

`environment`: production | staging. Manual deploy only.

Request:

```json
{
    "environment": "production",
    "branch": "main"
}
```

Response `202`:

```json
{
    "data": {
        "id": "dpl_z9x8c7",
        "project": {
            "id": "prj_a1b2c3",
            "name": "venn-landing"
        },
        "environment": "production",
        "branch": "main",
        "commit": null,
        "status": "queued",
        "url": null,
        "duration_seconds": null,
        "created_at": "2026-11-20T09:30:00Z",
        "ready_at": null
    },
    "meta": {}
}
```

### GET /api/v1/deployments/dpl_q1w2e3

Response `200`:

```json
{
    "data": {
        "id": "dpl_q1w2e3",
        "project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app"
        },
        "environment": "production",
        "branch": "main",
        "commit": {
            "sha": "c92b11f",
            "message": "Update payment form",
            "author": "rakapratama"
        },
        "status": "error",
        "url": "https://kasir-app-c92b11f.vercel.app",
        "duration_seconds": 38,
        "created_at": "2026-11-20T08:48:00Z",
        "ready_at": "2026-11-20T08:48:38Z"
    },
    "meta": {}
}
```

### GET /api/v1/deployments/dpl_q1w2e3/logs?level=error

`level`: info | warn | error (optional).

Response `200`:

```json
{
    "data": [
        {
            "id": "log_0006",
            "timestamp": "2026-11-20T08:48:36Z",
            "level": "error",
            "message": "src/pages/Payment.tsx(42,7): Property \"total\" does not exist on type \"Order\"."
        },
        {
            "id": "log_0007",
            "timestamp": "2026-11-20T08:48:38Z",
            "level": "error",
            "message": "Build failed with exit code 1"
        }
    ],
    "meta": {
        "deployment_id": "dpl_q1w2e3"
    }
}
```

### POST /api/v1/deployments/dpl_q1w2e3/rollback

Mock only.

Response `202`:

```json
{
    "data": {
        "id": "rbk_h6j7k8",
        "deployment_id": "dpl_q1w2e3",
        "project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app"
        },
        "status": "queued",
        "target": {
            "id": "dpl_p0a1s2",
            "project": {
                "id": "prj_d4e5f6",
                "name": "kasir-app"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "a01d77e",
                "message": "Add receipt print",
                "author": "rakapratama"
            },
            "status": "ready",
            "url": "https://kasir-app-a01d77e.vercel.app",
            "duration_seconds": 35,
            "created_at": "2026-11-19T07:30:00Z",
            "ready_at": "2026-11-19T07:30:35Z"
        },
        "created_at": "2026-11-20T09:30:00Z"
    },
    "meta": {}
}
```

## Monitoring

### GET /api/v1/projects/prj_d4e5f6/checks?range=24h

`range`: 24h | 7d | 30d.

Response `200`:

```json
{
    "data": [
        {
            "id": "chk_0024",
            "checked_at": "2026-11-20T09:30:00Z",
            "ok": false,
            "status_code": 502,
            "response_time_ms": null,
            "region": "sin1",
            "error": "Bad Gateway"
        },
        {
            "id": "chk_0023",
            "checked_at": "2026-11-20T08:30:00Z",
            "ok": false,
            "status_code": 502,
            "response_time_ms": null,
            "region": "sin1",
            "error": "Bad Gateway"
        }
    ],
    "meta": {
        "range": "24h"
    }
}
```

### POST /api/v1/projects/prj_d4e5f6/checks/run

Response `201`:

```json
{
    "data": {
        "id": "chk_9001",
        "checked_at": "2026-11-20T09:30:00Z",
        "ok": true,
        "status_code": 200,
        "response_time_ms": 176,
        "region": "sin1",
        "error": null
    },
    "meta": {}
}
```

### GET /api/v1/projects/prj_d4e5f6/metrics?range=24h

`range`: 24h | 7d | 30d. Real: built from the stored checks. Buckets are hourly (24h), 6-hourly (7d) and daily (30d); a bucket with no checks is left out. Checks are kept for 35 days.

Response `200`:

```json
{
    "data": {
        "response_time": {
            "unit": "ms",
            "points": [{ "t": "2026-11-19T10:00:00Z", "v": 247.3 }]
        },
        "uptime": {
            "unit": "percent",
            "points": [{ "t": "2026-11-19T10:00:00Z", "v": 100 }]
        },
        "error_rate": {
            "unit": "percent",
            "points": [{ "t": "2026-11-19T10:00:00Z", "v": 0 }]
        }
    },
    "meta": {
        "range": "24h",
        "checks": 12,
        "uptime": 100,
        "error_rate": 0,
        "avg_response_ms": 247
    }
}
```

### GET /api/v1/runtimes

Your GitHub projects. `version` is the Node version from `package.json` "engines" at the last deploy (`detected: true`), else Vercel's default `22.x` (`detected: false`). Supported: 18, 20, 22, 24.

Response `200`:

```json
{
    "data": [
        {
            "project": { "id": "prj_a1b2c3", "name": "venn-landing" },
            "runtime": "node",
            "version": "20.x",
            "detected": true
        }
    ],
    "meta": { "default": { "runtime": "node", "version": "22.x" } }
}
```

## Alerts and incidents

### GET /api/v1/incidents?status=open

`status`: open | resolved (optional).

Response `200`:

```json
{
    "data": [
        {
            "id": "inc_x1y2z3",
            "title": "kasir-app is down",
            "status": "open",
            "severity": "critical",
            "project": {
                "id": "prj_d4e5f6",
                "name": "kasir-app"
            },
            "cause": "502 Bad Gateway on 3 checks in a row",
            "started_at": "2026-11-20T08:52:00Z",
            "acknowledged_at": null,
            "resolved_at": null
        },
        {
            "id": "inc_v4b5n6",
            "title": "campus-api is slow",
            "status": "open",
            "severity": "warning",
            "project": {
                "id": "prj_j1k2l3",
                "name": "campus-api"
            },
            "cause": "Response time over 1500 ms",
            "started_at": "2026-11-20T07:55:00Z",
            "acknowledged_at": "2026-11-20T08:10:00Z",
            "resolved_at": null
        }
    ],
    "meta": {
        "page": 1,
        "per_page": 20,
        "total": 2
    }
}
```

### GET /api/v1/incidents/inc_x1y2z3

Response `200`:

```json
{
    "data": {
        "id": "inc_x1y2z3",
        "title": "kasir-app is down",
        "status": "open",
        "severity": "critical",
        "project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app"
        },
        "cause": "502 Bad Gateway on 3 checks in a row",
        "started_at": "2026-11-20T08:52:00Z",
        "acknowledged_at": null,
        "resolved_at": null,
        "affected_project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app",
            "source": "github",
            "repo": "rakapratama/kasir-app",
            "branch": "main",
            "environment": "production",
            "status": "down",
            "url": "https://kasir-app.vercel.app",
            "interval_minutes": 1,
            "last_check_at": "2026-11-20T09:29:00Z",
            "uptime_30d": 97.41,
            "response_time_ms": null,
            "created_at": "2026-11-10T09:30:00Z",
            "alert_rule": {
                "failed_checks_threshold": 3,
                "interval_minutes": 5
            }
        },
        "failed_checks": [
            {
                "id": "chk_0024",
                "checked_at": "2026-11-20T09:30:00Z",
                "ok": false,
                "status_code": 502,
                "response_time_ms": null,
                "region": "sin1",
                "error": "Bad Gateway"
            },
            {
                "id": "chk_0023",
                "checked_at": "2026-11-20T08:30:00Z",
                "ok": false,
                "status_code": 502,
                "response_time_ms": null,
                "region": "sin1",
                "error": "Bad Gateway"
            }
        ],
        "linked_deployment": {
            "id": "dpl_q1w2e3",
            "project": {
                "id": "prj_d4e5f6",
                "name": "kasir-app"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "c92b11f",
                "message": "Update payment form",
                "author": "rakapratama"
            },
            "status": "error",
            "url": "https://kasir-app-c92b11f.vercel.app",
            "duration_seconds": 38,
            "created_at": "2026-11-20T08:48:00Z",
            "ready_at": "2026-11-20T08:48:38Z"
        },
        "timeline": [
            {
                "at": "2026-11-20T08:48:00Z",
                "type": "deployment",
                "message": "Deployment dpl_q1w2e3 went live"
            },
            {
                "at": "2026-11-20T08:50:00Z",
                "type": "check_failed",
                "message": "Check failed: 502 Bad Gateway"
            }
        ]
    },
    "meta": {}
}
```

### POST /api/v1/incidents/inc_x1y2z3/acknowledge

Response `200`:

```json
{
    "data": {
        "id": "inc_x1y2z3",
        "title": "kasir-app is down",
        "status": "open",
        "severity": "critical",
        "project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app"
        },
        "cause": "502 Bad Gateway on 3 checks in a row",
        "started_at": "2026-11-20T08:52:00Z",
        "acknowledged_at": "2026-11-20T13:16:19Z",
        "resolved_at": null,
        "affected_project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app",
            "source": "github",
            "repo": "rakapratama/kasir-app",
            "branch": "main",
            "environment": "production",
            "status": "down",
            "url": "https://kasir-app.vercel.app",
            "interval_minutes": 1,
            "last_check_at": "2026-11-20T09:29:00Z",
            "uptime_30d": 97.41,
            "response_time_ms": null,
            "created_at": "2026-11-10T09:30:00Z",
            "alert_rule": {
                "failed_checks_threshold": 3,
                "interval_minutes": 5
            }
        },
        "failed_checks": [
            {
                "id": "chk_0024",
                "checked_at": "2026-11-20T09:30:00Z",
                "ok": false,
                "status_code": 502,
                "response_time_ms": null,
                "region": "sin1",
                "error": "Bad Gateway"
            },
            {
                "id": "chk_0023",
                "checked_at": "2026-11-20T08:30:00Z",
                "ok": false,
                "status_code": 502,
                "response_time_ms": null,
                "region": "sin1",
                "error": "Bad Gateway"
            }
        ],
        "linked_deployment": {
            "id": "dpl_q1w2e3",
            "project": {
                "id": "prj_d4e5f6",
                "name": "kasir-app"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "c92b11f",
                "message": "Update payment form",
                "author": "rakapratama"
            },
            "status": "error",
            "url": "https://kasir-app-c92b11f.vercel.app",
            "duration_seconds": 38,
            "created_at": "2026-11-20T08:48:00Z",
            "ready_at": "2026-11-20T08:48:38Z"
        },
        "timeline": [
            {
                "at": "2026-11-20T08:48:00Z",
                "type": "deployment",
                "message": "Deployment dpl_q1w2e3 went live"
            },
            {
                "at": "2026-11-20T08:50:00Z",
                "type": "check_failed",
                "message": "Check failed: 502 Bad Gateway"
            }
        ]
    },
    "meta": {}
}
```

### POST /api/v1/incidents/inc_x1y2z3/resolve

Response `200`:

```json
{
    "data": {
        "id": "inc_x1y2z3",
        "title": "kasir-app is down",
        "status": "resolved",
        "severity": "critical",
        "project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app"
        },
        "cause": "502 Bad Gateway on 3 checks in a row",
        "started_at": "2026-11-20T08:52:00Z",
        "acknowledged_at": null,
        "resolved_at": "2026-11-20T13:16:19Z",
        "affected_project": {
            "id": "prj_d4e5f6",
            "name": "kasir-app",
            "source": "github",
            "repo": "rakapratama/kasir-app",
            "branch": "main",
            "environment": "production",
            "status": "down",
            "url": "https://kasir-app.vercel.app",
            "interval_minutes": 1,
            "last_check_at": "2026-11-20T09:29:00Z",
            "uptime_30d": 97.41,
            "response_time_ms": null,
            "created_at": "2026-11-10T09:30:00Z",
            "alert_rule": {
                "failed_checks_threshold": 3,
                "interval_minutes": 5
            }
        },
        "failed_checks": [
            {
                "id": "chk_0024",
                "checked_at": "2026-11-20T09:30:00Z",
                "ok": false,
                "status_code": 502,
                "response_time_ms": null,
                "region": "sin1",
                "error": "Bad Gateway"
            },
            {
                "id": "chk_0023",
                "checked_at": "2026-11-20T08:30:00Z",
                "ok": false,
                "status_code": 502,
                "response_time_ms": null,
                "region": "sin1",
                "error": "Bad Gateway"
            }
        ],
        "linked_deployment": {
            "id": "dpl_q1w2e3",
            "project": {
                "id": "prj_d4e5f6",
                "name": "kasir-app"
            },
            "environment": "production",
            "branch": "main",
            "commit": {
                "sha": "c92b11f",
                "message": "Update payment form",
                "author": "rakapratama"
            },
            "status": "error",
            "url": "https://kasir-app-c92b11f.vercel.app",
            "duration_seconds": 38,
            "created_at": "2026-11-20T08:48:00Z",
            "ready_at": "2026-11-20T08:48:38Z"
        },
        "timeline": [
            {
                "at": "2026-11-20T08:48:00Z",
                "type": "deployment",
                "message": "Deployment dpl_q1w2e3 went live"
            },
            {
                "at": "2026-11-20T08:50:00Z",
                "type": "check_failed",
                "message": "Check failed: 502 Bad Gateway"
            }
        ]
    },
    "meta": {}
}
```

### GET /api/v1/alert-rules

Response `200`:

```json
{
    "data": {
        "failed_checks_threshold": 3,
        "interval_minutes": 5
    },
    "meta": {}
}
```

### PUT /api/v1/alert-rules

`failed_checks_threshold` 1..10, `interval_minutes` 1|5|10|30.

Request:

```json
{
    "failed_checks_threshold": 3,
    "interval_minutes": 5
}
```

Response `200`:

```json
{
    "data": {
        "failed_checks_threshold": 3,
        "interval_minutes": 5
    },
    "meta": {}
}
```

### GET /api/v1/notification-settings

Response `200`:

```json
{
    "data": {
        "in_app": true,
        "email": true
    },
    "meta": {}
}
```

### PUT /api/v1/notification-settings

Request:

```json
{
    "in_app": true,
    "email": false
}
```

Response `200`:

```json
{
    "data": {
        "in_app": true,
        "email": false
    },
    "meta": {}
}
```

## Settings and misc

### GET /api/v1/settings/account

Response `200`:

```json
{
    "data": {
        "id": "usr_k7d2m9",
        "name": "Raka Pratama",
        "email": "raka@venn.dev",
        "github": {
            "connected": true,
            "username": "rakapratama"
        },
        "created_at": "2026-11-06T09:30:00Z"
    },
    "meta": {}
}
```

### PATCH /api/v1/settings/account

Request:

```json
{
    "name": "Raka Pratama",
    "email": "raka@venn.dev"
}
```

Response `200`:

```json
{
    "data": {
        "id": "usr_k7d2m9",
        "name": "Raka Pratama",
        "email": "raka@venn.dev",
        "github": {
            "connected": true,
            "username": "rakapratama"
        },
        "created_at": "2026-11-06T09:30:00Z"
    },
    "meta": {}
}
```

### GET /api/v1/health

Public.

Response `200`:

```json
{
    "data": {
        "status": "ok"
    },
    "meta": {}
}
```

## Real endpoints (phase 4)

These no longer use `Mock.php`:

| Method    | Path                            | Notes                                                                                                                                                                                                                     |
| --------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET       | `/api/v1/workspaces`            | Workspaces you own.                                                                                                                                                                                                       |
| POST      | `/api/v1/workspaces`            | `{type, name}`. Slug is made from the name.                                                                                                                                                                               |
| GET       | `/api/v1/workspaces/{id}`       | 404 for workspaces you don't own.                                                                                                                                                                                         |
| PATCH     | `/api/v1/workspaces/{id}`       | `{name?, slug?}`. Slug: 3–40 chars, `a-z 0-9 -`, unique. 422 "That URL is taken. Try another one."                                                                                                                        |
| GET       | `/api/v1/settings/account`      | Your profile, `password_set`, `github`.                                                                                                                                                                                   |
| PATCH     | `/api/v1/settings/account`      | `{name, email}`. New email → `email_verified=false`, a code is mailed, `meta.next = "verify_email"`.                                                                                                                      |
| DELETE    | `/api/v1/settings/account`      | `{confirm: "<your email>"}`. Deletes user, workspaces, projects. 204, session ends.                                                                                                                                       |
| GET / PUT | `/api/v1/notification-settings` | `{in_app: bool, email: bool}`, stored per user.                                                                                                                                                                           |
| POST      | `/api/v1/reports`               | Public, 5 per minute. `{url, reason: phishing\|malware\|spam\|attack\|illegal\|other, details?, email?}`. Emailed to `MAIL_REPORTS_TO` (default: `MAIL_FROM_ADDRESS`). 201 `{id, status: "received"}`, 503 if mail fails. |

## Added after phase 4

| Method | Path                              | Notes                                                                                                                                                       |
| ------ | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DELETE | `/api/v1/workspaces/{id}`         | Team workspaces only. `{confirm: "<workspace name>"}`. Removes its projects and their Vercel projects. 204; 409 for the personal workspace; 422 wrong name. |
| GET    | `/api/v1/workspaces/{id}/export`  | Download `venn-<slug>.json`: projects, deployments, incidents, last 2000 checks per project. 5 per minute.                                                  |
| PUT    | `/api/v1/me/workspace`            | `{workspace: "wsp_..."}`. Sets the workspace `/me` and the dashboard show. 404 for workspaces you do not own.                                               |
| POST   | `/api/v1/deployments/{id}/cancel` | Queued: the record is deleted. Building: the Vercel build is stopped and the deploy is kept as `failed` ("Cancelled by you."). 204; 409 otherwise.          |
| POST   | `/api/v1/reports`                 | Now stored in `reports` and linked to a project when the address matches one of its deployments.                                                            |

Deleting a project or account also deletes the Venn-created Vercel projects (best effort; a Vercel error never blocks the delete).
Throttles: deploy, rollback and on-demand check are 10 per minute; delete account and update account are 5 per minute.
