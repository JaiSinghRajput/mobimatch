# Product Requirements — MobiMatch v2

## 1. Product goal

MobiMatch helps mobile repair technicians find spare-part compatibility notes. The product must not assume that every searchable identifier is a mobile phone model. A Battery entry may contain a battery part number, several phone names, or any other text the administrator chooses.

## 2. Product components

- **User Android app:** `mobimatch`
- **Admin Android app:** `mobimatch-admin`
- **Combined backend:** one API and one PostgreSQL database, with Redis for suitable server-side caching.

Both apps use the same backend. Admin-only operations are protected by server-side authorization.

## 3. Core information architecture

The only content hierarchy exposed to users is:

`Home → Category → Search within that category → Full matching text entries`

There is no global mobile-model catalogue and no brand-first browsing.

### Home screen

- Show active categories as the primary home content.
- Provide a search field for category names only.
- Category search filters the category list; it does not search entry text globally.
- Users can browse categories without typing.
- Categories are displayed alphabetically (A–Z).
- Tapping a category opens that category's entries.

### Category screen

- Show the selected category name.
- Provide a search field scoped only to entries in the selected category.
- Show active entries belonging to that category.
- Search returns the complete original entry whenever its text matches.
- Do not show matching fragments only; do not split text on `=`.
- Do not search other categories from this screen.

## 4. Category entries — central product concept

A category entry is one administrator-authored plain-text string associated with exactly one category.

Example:

Category: `Battery`

Entry: `BT6829G = redmi note 9 pro = vivo y30`

Requirements:
- Treat the entire entry as opaque text.
- Preserve the exact original text entered by the administrator for display.
- Do not parse `=` or any other separator.
- Do not identify brands, phone models, battery models, part numbers, or compatibility groups.
- Do not create relationships between words inside the entry.
- An entry belongs to one category only. It must never appear in another category unless an administrator separately creates another entry there.
- Each saved entry is a separate record. The admin UI adds/edits entries as individual text records; no bulk parser or automatic line splitting is required in MVP.
- Support editing, activating/deactivating, and deleting an entry with confirmation. Prefer soft deletion/archive where practical so accidental deletion can be recovered.

## 5. Search behavior

### Category search on Home
- Searches category names only.
- Case-insensitive matching.
- Partial text matching is supported.
- Results remain alphabetically ordered.

### Entry search inside a category
- Searches only the selected category's active entries.
- Case-insensitive partial matching across the entire saved text.
- A match anywhere in the entry returns the complete entry.
- Matching must not alter the displayed original text.
- The first MVP may use PostgreSQL case-insensitive substring search with suitable indexing. Advanced typo correction/ranking can be deferred if it materially increases cost.
- Empty search shows the category's active entries, subject to pagination if needed.
- No match shows a simple “No matching entries found” state.

## 6. User authentication and profile

- Google sign-in.
- Existing Google identity signs into its existing MobiMatch account; do not create duplicate accounts for the same Google subject.
- New users must complete their profile before app access.
- Profile fields: Google-managed name and email; user-provided phone number, shop name, and city.
- Phone number is not OTP-verified in MVP.
- User must accept Terms & Conditions and Privacy Policy before completing registration.
- Users can edit phone, shop name, and city; Google-managed name/email are not editable in MobiMatch.
- Users may be signed in on multiple devices.
- Provide current-device logout and log out from all devices.
- Session remains active until logout, account deletion, deactivation, or revocation.
- Users can request/delete their own account through an in-app flow. Also provide the public web account-deletion resource required by Google Play policy.
- A deactivated account cannot sign in; only an administrator can reactivate it.
- A user cannot change the Google identity linked to the account in MVP.

## 7. User issue reports

Authenticated users can report an issue. Fields:
- Category (contextual, preselected where launched from a category)
- Related entry (optional reference)
- Report type: incorrect information, missing information, other
- Description (optional)

Reports are linked to the user and can be reviewed and marked by admins. Do not allow normal users to edit official category entries.

## 8. Admin authentication and authorization

- Admins use Google sign-in.
- Backend checks the verified Google email against an admin allowlist.
- Multiple admins, equal permissions.
- Admins can view/manage the allowlist.
- Removing an email revokes admin access immediately, including existing sessions; check current allowlist on every protected admin request or use an equivalent immediate revocation mechanism.
- Unauthorized people may install the Admin APK but cannot access admin APIs.
- Initial bootstrap admin is configured using `INITIAL_ADMIN_EMAIL` at deployment.

## 9. Admin App functionality

Admin navigation:
1. Categories
2. Users
3. Issue reports
4. Admin allowlist

Category management:
- Create category.
- Rename category.
- Activate/deactivate category.
- List/search categories.
- Categories are ordered alphabetically in User App; no custom ordering required.

Entry management within a category:
- Add one plain-text entry.
- View entries in that category.
- Edit the exact text.
- Activate/deactivate entry.
- Delete/archive entry with confirmation.
- No parser, no model matching, no brand matching, no compatibility group merge, no missing-model auto-creation, and no bulk import parser.

User management:
- View registered users.
- Deactivate/reactivate user accounts.

Issue reports:
- View report details and context.
- Update report status.

Admin allowlist:
- Add/remove administrator email addresses.
- Confirm before removing admin access.

## 10. UI and platform

- Android apps only; minimum Android 10 (API 29).
- Phone-first responsive layouts; tablet-specific layouts not required.
- English initially; structure user-facing strings for future localization.
- Clean, simple light theme.
- Temporary text-based MobiMatch branding.
- User App must remain lightweight and search-focused.
- Admin App is separate and privately distributed unless the client later chooses managed Play distribution.

## 11. Online behavior

- Internet connection required.
- No offline compatibility database and no client-side offline search cache.
- Show connection-required state with retry and recover when connectivity returns.
- Redis is backend cache only, not offline storage.
- Invalidate relevant cached category/entry search data when admins modify it.

## 12. Explicitly removed from product

The following old model-centric concepts are removed:
- Brands table and brand management.
- Mobile models table and model management.
- Model numbers and model IDs.
- Compatibility groups as structured entities.
- `=` parsing or regex parsing.
- Missing model/brand detection or creation.
- Model matching and cross-brand compatibility logic.
- Compatibility group conflict detection/merge workflow.
- Model-first and category-first dual workflows.
- Search across a universal mobile-model catalogue.
- Brand popularity/order and model browsing.

## 13. Future scope, not MVP

- AdMob and custom ads.
- Detailed analytics.
- Admin announcements.
- WhatsApp support.
- CSV/Excel import (only if later requested; it must not be confused with the removed compatibility parser).
- Advanced typo-tolerant search.
- Hindi and other translations.
- Full audit history and advanced restore/versioning.

## 14. Acceptance criteria

1. Home displays active categories and category-name search.
2. Selecting a category opens a category-scoped entry list.
3. Admin can add the exact string `BT6829G = redmi note 9 pro = vivo y30` to Battery.
4. The string is not split, parsed, or transformed.
5. Searching `vivo y30` inside Battery returns the complete original entry.
6. The same entry is not visible under Display unless separately added there.
7. Searching for `vivo y30` from Home does not search entry content; Home searches category names only.
8. Admin can edit, deactivate, and archive/delete entries.
9. Non-admin users cannot modify categories or entries.
10. Google authentication, profile completion, admin allowlist, user deactivation, and issue reporting work as specified.
11. Search/cache results update after admin edits without stale entries remaining beyond the defined cache invalidation behavior.
