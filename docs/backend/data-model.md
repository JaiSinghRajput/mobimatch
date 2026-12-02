# Backend Data Model — MobiMatch v2

## Design principle

Store category entries as opaque text. Do not create structured brand/model/part entities from the words in an entry.

## Core tables

### `categories`
- `id`: UUID primary key
- `name`: text, required
- `name_search`: optional normalized/search column, or use database expression index
- `is_active`: boolean, default true
- `created_at`, `updated_at`: timestamps
- `deleted_at`: nullable timestamp for archive/soft delete

Category names should be unique among non-deleted records using case-insensitive uniqueness, unless product owner later explicitly allows duplicates.

### `category_entries`
- `id`: UUID primary key
- `category_id`: UUID foreign key to categories
- `content`: text, required; exact administrator-entered value
- `is_active`: boolean, default true
- `created_by_admin_id`: reference to admin/user identity as appropriate
- `updated_by_admin_id`: nullable reference
- `created_at`, `updated_at`: timestamps
- `deleted_at`: nullable timestamp for archive/soft delete

Each entry belongs to exactly one category. Do not split content by equals signs, commas, pipes, hyphens, spaces, or line breaks. Do not create child rows from its contents.

### `users`
Store Google subject identifier as the stable external identity key, email, Google-managed name, phone, shop name, city, account status, and timestamps. Do not use email alone as the Google identity key.

### `admin_allowlist`
- `id`: UUID
- `email_normalized`: unique email
- `created_at`, `created_by`

The backend must check allowlist membership on every protected admin request or use immediate revocation with equivalent guarantees.

### `issue_reports`
- `id`: UUID
- `user_id`: user reference
- `category_id`: nullable category reference
- `category_entry_id`: nullable entry reference
- `report_type`: enum/string from allowed values
- `description`: nullable text
- `status`: e.g. open, reviewing, resolved, rejected
- timestamps

### `user_sessions` (if application-managed refresh sessions are persisted)
Store hashed refresh-token/session identifiers, user reference, device/session metadata where appropriate, expiry/revocation timestamps. Never store raw refresh tokens.

## Search indexes

- Case-insensitive category-name index for Home category search.
- Category-scoped entry search index. For substring matching, consider PostgreSQL `pg_trgm` GIN index on `content` plus `category_id` filtering, or a simpler `ILIKE` approach if dataset size is small.
- Always return `category_entries.content` as stored.

## Redis

Redis is an optimization only. PostgreSQL remains source of truth. Cache only public category lists and public category entry search results. Include category ID and search term/scope in keys. Invalidate affected keys when category or entry records are created, edited, activated/deactivated, or archived/deleted. Never cache user-specific/admin data in shared keys.

## Reset / migration instruction

The owner confirms there is no application data to preserve and authorizes a clean reset for this redesign.

Implementation requirements:
1. Identify the configured target database and environment before running destructive SQL.
2. Confirm it is the intended MobiMatch development database. Do not infer from a default connection string.
3. If any data is present that the owner has not explicitly confirmed disposable, stop and take a backup/ask for confirmation.
4. Drop only MobiMatch-owned legacy tables/schema objects that implement the old model-centric design, using a reviewed migration. Do not drop PostgreSQL system schemas, database roles, unrelated app tables, or unrelated databases.
5. Create the new schema from versioned migrations.
6. Remove obsolete ORM models, API routes, seed data, and tests for brands/models/compatibility groups/parser.
7. Add migration and integration tests for category isolation and exact text preservation.
8. Never run destructive reset automatically in production deployments. Production reset requires explicit environment guard and separate confirmation.

## Important invariant

An entry inserted under Battery cannot be returned by a Display query, even if the text is identical. The category foreign key and mandatory category filter enforce this invariant.
