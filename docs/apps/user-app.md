# User App — `mobimatch`

## Purpose

A lightweight Android app for browsing categories and searching the text entries inside a selected category.

## Main screens

1. Google sign-in.
2. Mandatory profile completion and legal acceptance.
3. Home: category search and alphabetical category list.
4. Category: category-scoped entry search and complete entry list.
5. Report issue.
6. Profile/settings: edit permitted fields, logout, logout all devices, account deletion, Terms, Privacy.
7. Connection-required and maintenance states.

## Home behavior

- Search field placeholder: `Search categories...`
- Search only category names.
- Show active categories alphabetically.
- Selecting a category opens its detail/list screen.
- Do not show global search across entry content.

## Category behavior

- Search field placeholder: `Search in [Category]...`
- Query only entries belonging to the selected category.
- Return full entry text when any part matches.
- Render entry text as plain text; do not split on `=` or format fragments as separate models.
- Show a clear no-results state.
- Optional copy action may copy the complete entry; no share button in MVP.

## Visual style

Simple light theme, text-first UI, minimal decoration, phone-first. Category names and entry content should be readable. Do not add brand logos, model cards, model counts, or compatibility badges.

## Network

Online-only. Do not persist a local compatibility catalogue. Show connection state and retry; refresh after connectivity returns.
