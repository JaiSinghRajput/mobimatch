# System Architecture — MobiMatch v2

```text
mobimatch (Android User App) ----\
                                  > HTTPS API (combined backend) -> PostgreSQL
mobimatch-admin (Android Admin) -/                         |
                                                            -> Redis (optional cache)
```

## Responsibilities

### User App
- Browse/search categories.
- Search entries within selected category.
- Display full original text.
- Manage own profile/session and submit reports.

### Admin App
- Manage categories and opaque text entries.
- Manage users, reports, and admin allowlist.

### Backend
- Verify Google identity.
- Enforce user/admin access.
- Scope entry searches by category.
- Validate and persist plain text without semantic parsing.
- Invalidate cached category/entry results.

### PostgreSQL
Authoritative data store for users, categories, category entries, reports, and admin allowlist.

### Redis
Optional server-side cache for public category lists and category-scoped entry search results. A cache miss must fall back to PostgreSQL. Cache failures must not corrupt writes or cause cross-category results.

## Critical invariants

1. A category entry has one category ID.
2. Every entry search requires a category ID.
3. No Home API searches entry text.
4. Full original content is returned to clients.
5. No model/brand/part parsing exists.
6. Admin authorization is always enforced server-side.
