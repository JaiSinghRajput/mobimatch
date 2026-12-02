# Admin App — `mobimatch-admin`

## Purpose

A separate Android app for managing categories, plain-text entries, users, issue reports, and the administrator allowlist.

## Authentication

Google sign-in. Backend allowlist is authoritative. Hiding admin UI is not security; every admin API request must be authorized by the backend.

## Category workflow

- List active and inactive categories.
- Create a category.
- Edit category name.
- Activate/deactivate category.
- Confirm destructive/archive actions.

## Entry workflow

Inside a category, admins can:
- Add one plain-text entry using a text input.
- View entries.
- Edit an entry.
- Activate/deactivate an entry.
- Archive/delete an entry with confirmation.

**Do not implement a parser.** Do not split entries by newline, equals sign, commas, or any other separator. One save operation creates one entry record. Do not infer brands, phone models, part numbers, or relationships.

Example content saved as a single entry:

`BT6829G = redmi note 9 pro = vivo y30`

The preview should show the text as it will appear in the User App. Admin can edit the string before saving. No multi-line bulk import is required for MVP.

## User and report management

- List users; view profile; deactivate/reactivate.
- View issue reports; update status.

## Admin allowlist

- List/add/remove admin emails.
- Confirm before removing an admin.
- Display clear warning that removal revokes access immediately.

## Release

Private APK distribution was the original preference. If avoiding Android's sideloading warning is a requirement, use a Play-managed distribution channel such as a private/managed Google Play deployment where eligible. Do not bypass Play Protect or Android package-install safeguards.
