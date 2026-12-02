# MobiMatch — Coding Agent Documentation

**Revision:** 2.0 — Category-centric data model  
**Status:** Supersedes the earlier model-centric requirements  
**Applications:** `mobimatch` (User App), `mobimatch-admin` (Admin App), one combined backend

## Read and implement in this order

1. `product/requirements.md` — source of truth for user and admin behavior.
2. `architecture/decisions.md` — confirmed product/architecture decisions and removed concepts.
3. `backend/data-model.md` — new minimal data model and destructive reset instruction.
4. `backend/api-contract.md` — proposed API surface.
5. `apps/user-app.md` and `apps/admin-app.md` — app-specific behavior.
6. `backend/security.md` — authentication, authorization, data safety.
7. `quality/testing.md` — acceptance tests.
8. `release/google-play.md` — compliant Android release guidance.
9. `delivery/phase-plan.md` — implementation sequence and budget discipline.

## Project layout

```text
/backend          # One API, PostgreSQL, Redis
/mobimatch        # Android User App
/mobimatch-admin  # Android Admin App
/docs             # This documentation
```

## Critical change in v2

MobiMatch is **category-centric**, not mobile-model-centric. A category owns independent plain-text entries. An entry is opaque text and is never parsed into brands, mobile models, part models, or compatibility relationships.

Example entry under Battery:

`BT6829G = redmi note 9 pro = vivo y30`

The exact saved text is displayed to users. Searching for `vivo y30` in Battery returns the complete original entry. The entry does not exist in Display unless an administrator separately adds it there.

## Coding agent rules

- Treat this documentation as the source of truth. If code or old docs conflict, follow this v2 specification.
- Do not rebuild the old model/brand/compatibility-group parser system.
- Do not infer entities from words inside an entry.
- Do not silently normalize or rewrite saved entry text.
- Use migrations and tests; never drop unrelated database objects.
- The owner has confirmed there is no production data to preserve and has authorized resetting the existing MobiMatch application schema. Before reset, verify the target database/environment and take a backup if any environment contains data not explicitly confirmed disposable.
- Keep the implementation within the agreed ₹8,000 MVP budget. Defer advanced features instead of implementing partial, unreliable versions.
