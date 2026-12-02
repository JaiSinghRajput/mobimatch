# Android Distribution and Google Play Compliance

## Important limitation

No developer can guarantee that Android, Google Play Protect, or device manufacturers will never display a warning. The project must not bypass, disable, hide, or interfere with Android security checks.

## User App (`mobimatch`)

- Publish through the Client's Google Play Developer account or another account the Client controls.
- Use Android App Bundle (`.aab`) for Play submission.
- Use Play App Signing and protect upload keys.
- Keep package name/application ID stable after first publication.
- Set `minSdk` to Android 10 / API 29 as agreed.
- Set `targetSdk` to the current Google Play requirement at submission time; verify Play Console's current target API deadline immediately before release rather than hardcoding an outdated policy assumption.
- Complete Data safety form accurately.
- Provide public Privacy Policy URL.
- Provide in-app account deletion and public web account deletion request resource if users can create accounts.
- Request only permissions essential to documented functionality.
- Avoid broad storage, contacts, SMS, accessibility, overlay, package-install, or device-admin permissions unless a legitimate approved feature requires them.
- Use HTTPS; do not allow cleartext production traffic.
- Use production signing and test release builds.
- Do not include debug menus, test credentials, hidden behavior, or deceptive claims.
- Complete Play app access instructions if reviewers need authenticated access.
- Follow current Google Play User Data, account deletion, privacy, ads (if later added), and Families/target-audience policies as applicable.

## Admin App (`mobimatch-admin`)

The original preference is private APK distribution. Direct APK sideloading can trigger Android's “install unknown apps” warning and Play Protect checks. This is normal Android security behavior and must not be suppressed.

If the client requires the lowest-friction, trusted installation experience, evaluate managed/private Google Play distribution for the client's organization. Availability and setup depend on the client's Google Play/Android Enterprise arrangement. If distributed as a direct APK, clearly explain the normal Android installation confirmation to admins and distribute signed APKs over an authenticated HTTPS channel.

- Sign every release with a controlled release key.
- Never tell users to disable Play Protect.
- Do not use package installer tricks or hidden installation behavior.
- Check version metadata from a trusted HTTPS endpoint.
- Mandatory update can block app features, but the app must not attempt to silently install itself.

## Release checklist

- Verify package IDs and signing keys.
- Build release, not debug, artifacts.
- Run dependency and vulnerability checks.
- Remove test secrets and development endpoints.
- Verify privacy policy and account deletion URL.
- Complete Data safety and app content declarations accurately.
- Test login and reviewer access.
- Verify all requested permissions are justified.
- Test installation/update/uninstall on clean devices.
- Monitor Play Console pre-launch reports and policy notices.
