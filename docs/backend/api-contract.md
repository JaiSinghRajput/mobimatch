# API Contract — Proposed MVP

Use consistent JSON responses, validation errors, pagination, and authenticated routes. Exact URL naming may follow the existing backend conventions, but semantics must remain as specified.

## Public/authenticated user routes

- `GET /categories?query=` — active categories only; Home searches category names only; alphabetical order.
- `GET /categories/:categoryId/entries?query=&cursor=` — active entries for this category only; partial case-insensitive text search; return full `content` field.
- `GET /me` — current user profile.
- `PATCH /me` — update phone, shop name, city only.
- `POST /reports` — submit issue report.
- `DELETE /me` — initiate account deletion and revoke sessions.
- `POST /auth/logout` — revoke current session.
- `POST /auth/logout-all` — revoke all sessions.

## Admin routes (all require current allowlist authorization)

- `GET /admin/categories`
- `POST /admin/categories`
- `PATCH /admin/categories/:id`
- `POST /admin/categories/:id/deactivate`
- `POST /admin/categories/:id/activate`
- `GET /admin/categories/:id/entries`
- `POST /admin/categories/:id/entries` — create exactly one opaque text entry.
- `PATCH /admin/entries/:id` — edit exact content/status.
- `POST /admin/entries/:id/deactivate`
- `POST /admin/entries/:id/activate`
- `DELETE /admin/entries/:id` — archive/soft-delete by default.
- `GET /admin/users`
- `POST /admin/users/:id/deactivate`
- `POST /admin/users/:id/reactivate`
- `GET /admin/reports`
- `PATCH /admin/reports/:id` — update status.
- `GET /admin/allowlist`
- `POST /admin/allowlist`
- `DELETE /admin/allowlist/:id`

## Entry response shape

```json
{
  "id": "uuid",
  "categoryId": "uuid",
  "content": "BT6829G = redmi note 9 pro = vivo y30",
  "updatedAt": "ISO-8601 timestamp"
}
```

The client renders `content` as plain text, preserving punctuation, capitalization, spacing, and separators. Do not parse or split it.

## Search rules

- Home category query searches category names only.
- Category entries query always includes category ID as a mandatory filter.
- No endpoint may search all entry text across categories for the Home search.
- An entry matching the query is returned in full.
- Empty query returns active entries for that category.

## Validation

- Reject blank category names and blank entry content.
- Apply reasonable maximum lengths and request-body limits.
- Trim only outer whitespace if the product owner explicitly approves; default behavior should preserve entered content. If trimming is applied for validation, retain original content in storage or make the normalization rule explicit.
- Never accept category ID from an untrusted client as proof of authorization; validate ownership/scope server-side.
