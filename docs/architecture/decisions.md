# Architecture Decisions — MobiMatch v2

## Accepted decisions

1. Three project parts: combined backend, `mobimatch-admin`, and `mobimatch`.
2. Category is the sole content grouping users browse.
3. A category contains independent opaque text entries.
4. Entry text is displayed exactly as saved.
5. Search on Home is category-name-only.
6. Search inside a category is scoped to that category's entry text.
7. A match returns the full original entry.
8. Each entry belongs to exactly one category.
9. No model, brand, part taxonomy, compatibility graph, or parser.
10. Shared backend and PostgreSQL; Redis is optional server-side cache.
11. Google authentication and server-side admin allowlist.
12. Android 10+; online-only; English initially; light theme.
13. Daily database backups, seven-day retention, basic uptime monitoring, subject to hosting configuration.
14. Core MVP only; advertising, detailed analytics, announcements, and WhatsApp are later phase.

## Superseded decisions

Any previous PRD or code describing brands, mobile models, model numbers, compatibility groups, parser rules, missing-model detection, conflict merging, model-first search, or category-first model selection is superseded by v2.

## Search implementation decision

MVP search uses case-insensitive partial matching within the relevant scope. The display value always comes from the original stored text. If the implementation uses normalized text for matching, normalized text must never replace the original display value. Advanced fuzzy/typo-tolerant ranking is deferred unless it can be delivered with negligible additional complexity.

## Data reset authorization

The owner explicitly states that no application data exists and authorizes resetting the existing MobiMatch application database to adopt this new schema. This authorization applies only to MobiMatch-owned application tables/schema in the intended development database. It does not authorize deleting VPS files, unrelated databases, database roles, backups, or other applications' data.
