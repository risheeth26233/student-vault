# Student-Vault mobile

The native Student Central Hub uses Expo SDK 58 and React Native. Expo Router provides five destinations, links into the app, and Android back navigation. Clerk Account Portal handles authentication through a platform browser session and Clerk stores tokens via Expo SecureStore. Mobile requests use the same authenticated Fastify API and PostgreSQL records as the web app.

Expo gives this project native navigation, secure device storage, and Android and iOS build configuration while keeping the existing React/Vite client intact. Capacitor would reuse more UI code, but the existing pages and PWA depend on browser navigation and storage. The native client shares API types and imports the existing platform-neutral GuruGraph rules.

## Local development

1. From `mobile/`, run `npm ci` and copy `.env.example` to `.env.local`.
2. Provide the **publishable** key for the same Clerk instance as the backend and the HTTPS API origin. Keep secret keys in the backend. Register `com.studentvault.app` for Android and iOS in Clerk Native applications, enable the Native API, and configure the callback `com.studentvault.app://callback` for the selected instance. Use an isolated Clerk development instance and synthetic accounts for verification.
3. Apply the Prisma migrations on a verified test environment, then run `npx expo run:android` with the Android SDK and a device or emulator. Expo Go alone does not verify the app’s registered authentication callback.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run bundle:android` from `mobile/`. The Android bundle command exports JavaScript and assets. An installable APK requires a native build.

For EAS, link the app to the authorized Expo project from `mobile/`. Use `npx eas-cli build --platform android --profile preview` for a signed APK or `--profile production` for an Android App Bundle. To install an APK on an attached emulator or device, use `adb install -r <path-to-apk>`. iOS uses the same bundle identifier and requires an Apple signing identity for device or distribution builds.

## Android release status

The `preview` profile is configured to request an installable APK. No APK has been built or published yet. Before starting Expo Build, link this app to the existing authorized Expo project (do not create a duplicate), set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` in the Expo `preview` environment for the same Clerk instance as the backend, and register the Android package `com.studentvault.app` in Clerk Native applications with Native API enabled. The Expo `@clerk/expo` plugin registers the hosted-auth callback. The EAS build must also receive `EXPO_PUBLIC_API_URL=https://student-vault-467y.onrender.com`; API secrets remain server-side. A successful Android JavaScript export is not an APK.

The current feature branch is `codex/student-central-hub`. CI passed for commit `39cf7a6`, including the mobile clean install, tests, typecheck, lint and Android bundle export. A follow-up added `expo-system-ui` and removed unused Android permissions; its mobile tests, lint, typecheck and Expo SDK dependency check pass locally. Cloud build, APK signing, installation, live Clerk authentication and live backend API access are still pending. `eas whoami` reports that the machine is not logged in, and this repository does not include an EAS project ID. Expo account sign-in is required before linking the existing project or starting a cloud build. The public readiness endpoint did not connect during the latest read-only check. Do not publish an APK link until an actual APK exists and its build is verified.

The current npm audit reports four moderate findings across the Expo/Clerk dependency chain and `minimatch`; it offers major downgrades to older Expo and Clerk versions. Those downgrades were not applied because the app is pinned to Expo SDK 58. Recheck the audit when SDK-compatible patched versions are available.

## Current coverage

| Area | Available in this client |
|---|---|
| Home | Daily classes, upcoming exams, pending assignments, and attendance using backend responses |
| Vault | Browse and filter loaded topic notes and files. Open server-authorized HTTPS download links |
| Planner | Weekly class creation, editing, overlap prompts and removal, basic assignment creation and completion, attendance recording |
| Insights | Recorded assessments and deterministic mastery estimates with evidence counts and confidence |
| Profile | Server-assigned Student-Vault ID, optional academic profile and sign-out |

Academic API requests require connectivity. The app keeps already loaded screen data in memory, re-reads when requested, and discards authenticated screen state when the account changes. The current client has no persistent academic cache or queued writes. Timetable entries repeat by local weekday and wall clock time. Native push, camera and uploads, grading schemes, handwriting, AI and teacher workflows have not yet been ported to mobile. Use the existing web features where available.
