# Quality and Acceptance Tests

## Critical category isolation tests

1. Create Battery and Display categories.
2. Add `BT6829G = redmi note 9 pro = vivo y30` to Battery.
3. Search `vivo y30` in Battery: result contains the entire exact saved string.
4. Search `vivo y30` in Display: no result unless a separate Display entry exists.
5. Home search for `vivo y30` does not return Battery based on entry content; Home only searches category names.
6. Add an identical string independently to Display; both category records remain independent.
7. Editing an entry changes only that entry and does not affect other categories.
8. Deactivating an entry hides it from User App but preserves it for admin review/reactivation.

## Text preservation tests

- Preserve original capitalization, punctuation, separators, and internal spacing for display.
- Matching may be case-insensitive, but returned content is the original stored value.
- The API and UI do not split on `=`.
- Empty/whitespace-only entries are rejected.

## Authentication and authorization

- New Google identity requires profile completion.
- Existing identity maps to existing account.
- Non-allowlisted user cannot call admin endpoints.
- Removing an admin allowlist entry immediately blocks subsequent admin API calls.
- Deactivated users cannot access user endpoints.
- Logout-all revokes all active sessions.

## App tests

- Home category search and alphabetical ordering.
- Category-scoped search and full-entry rendering.
- No-result state.
- Network unavailable/retry/recovery.
- Issue report submission and admin status update.
- Account deletion flow.

## Release checks

- Signed release artifact.
- No debug flags, test endpoints, or embedded secrets in release builds.
- Test on supported Android versions/devices.
- Verify Play Console declarations and privacy/account deletion links before publishing.
