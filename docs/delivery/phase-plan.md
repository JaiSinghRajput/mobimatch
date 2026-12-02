# Implementation Plan and Scope Control

## Build order

### Phase 0 — Reset and foundation
- Confirm development DB target.
- Apply reviewed destructive migration limited to MobiMatch-owned legacy schema.
- Remove legacy model/brand/compatibility parser code and obsolete tests.
- Create new category-centric schema and migration tests.
- Configure development and production environments separately.

### Phase 1 — Backend
- Google identity verification and user profile.
- Admin allowlist authorization.
- Category CRUD.
- Category-entry CRUD.
- Category-name search.
- Category-scoped entry text search returning full original content.
- User management and issue reports.
- Redis caching only if it adds value; ensure invalidation correctness.

### Phase 2 — User App (`mobimatch`)
- Google sign-in and profile completion.
- Home category list/search.
- Category entry list/search.
- Full original entry display.
- Reports, profile, logout, account deletion.

### Phase 3 — Admin App (`mobimatch-admin`)
- Google sign-in and allowlist gate.
- Category management.
- Plain-text entry management.
- User management and issue reports.
- Admin allowlist management.

### Phase 4 — QA and release
- Run category-isolation tests.
- Test account deletion, permissions, and session revocation.
- Test Android release builds.
- Prepare Play listing/privacy materials for User App.
- Prepare signed private Admin APK or managed private distribution.

## Budget discipline

Agreed development budget: ₹8,000. Build the smallest complete, usable version. Do not add Phase 2 features to MVP without explicit scope/budget approval. Prefer reliable category CRUD and search over advanced fuzzy search, complex analytics, ads, or elaborate admin dashboards.

## Phase 2 / later

Ads, analytics, announcements, WhatsApp support, CSV import, advanced typo tolerance, localization, and full audit/version history remain deferred.
