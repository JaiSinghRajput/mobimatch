# Backend Security Requirements

- HTTPS for all production traffic.
- Verify Google ID tokens server-side; use Google subject (`sub`) as stable identity.
- Enforce user/admin permissions on the backend for every protected endpoint.
- Check current admin allowlist membership on every admin request or implement equivalent immediate revocation.
- Rate-limit authentication and public search/report endpoints.
- Validate request schemas and impose request-size limits.
- Use parameterized database queries/ORM-safe operations.
- Store secrets in environment/secret management, never in source control or mobile app bundles.
- Store refresh/session tokens hashed if persisted; support current/all-device revocation.
- Do not log access tokens, refresh tokens, passwords, or unnecessary personal data.
- Restrict database and Redis network exposure; bind to private interfaces where possible.
- Use least-privilege database credentials.
- Redis must not be the source of truth.
- Cache public category/entry data only; never mix private user/admin responses in shared cache keys.
- Invalidate category/entry cache after all content/status changes.
- Daily database backup, seven-day retention, and restore test/documentation.
- Keep security-relevant auth/system logs without building an admin activity-history UI.
- Provide in-app account deletion and a public account deletion web resource for Play policy.
