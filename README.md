# AOSP Messaging Keypad

Goal: adapt [AOSP Messaging](https://android.googlesource.com/platform/packages/apps/Messaging/) for a **240 × 320 pixel**, **160 DPI** Android 11 (API 30) handset with **D-pad and physical keypad navigation**.

## Status
**Bootstrap only — no APK yet.** The import workflow downloads the Android 11 AOSP Messaging sources into `aosp/`. The build workflow intentionally fails until the original platform-specific dependencies are adapted for standalone Gradle compilation. An APK must not be represented as functional until SMS/MMS, role selection, focus handling, and UI testing are completed.

## Run source import
1. Open **Actions** → **Import AOSP Messaging source**.
2. Select **Run workflow**, keeping `android-11.0.0_r1` initially.
3. Check the job logs. If the historical tag is unavailable in this project, change the revision to an existing Android 11 branch or tag.
4. Once imported, inspect `aosp/`.

## Planned behavior
- Conversation list and message composer optimized for 240 × 320 mdpi.
- D-pad navigation with clear focus indication.
- Hardware OK, Back, and configurable softkey handling.
- Android 11 default SMS app registration and SMS/MMS compatibility.
- Reproducible, signed APK through GitHub Actions after build conversion.

## Notes
AOSP Messaging uses Android platform build files and internal dependencies. Simply adding a Gradle workflow cannot compile it. `aosp/` retains upstream code and license files; downstream porting work belongs under `app/` or patches with documented provenance.

Upstream code is licensed under Apache License 2.0; preserve source notices.
