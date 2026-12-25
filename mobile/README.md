# Student-Vault mobile

The native Student Central Hub uses Expo SDK 58 and React Native. Expo Router provides five destinations, links into the app, and Android back navigation. Clerk Account Portal handles authentication through a platform browser session and Clerk stores tokens via Expo SecureStore. Mobile requests use the same authenticated Fastify API and PostgreSQL records as the web app.

Expo gives this project native navigation, secure device storage, and Android and iOS build configuration while keeping the existing React/Vite client intact. Capacitor would reuse more UI code, but the existing pages and PWA depend on browser navigation and storage. The native client shares API types and imports the existing platform-neutral GuruGraph rules.

## Local development

1. From `mobile/`, run `npm ci` and copy `.env.example` to `.env.local`.
2. Provide the **publishable** key for the same Clerk instance as the backend and the HTTPS API origin. Keep secret keys in the backend. Register `com.studentvault.app` for Android and iOS in Clerk Native applications, enable the Native API, and configure the callback `com.studentvault.app://callback` for the selected instance. Use an isolated Clerk development instance and synthetic accounts for verification.
3. Apply the Prisma migrations on a verified test environment, then run `npx expo run:android` with the Android SDK and a device or emulator. Expo Go alone does not verify the app’s registered authentication callback.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run bundle:android` from `mobile/`. The Android bundle command exports JavaScript and assets. An installable APK requires a native build.

For EAS, link the app to the authorized Expo project from `mobile/`. Use `npx eas-cli build --platform android --profile preview` for a signed APK or `--profile production` for an Android App Bundle. To install an APK on an attached emulator or device, use `adb install -r <path-to-apk>`. iOS uses the same bundle identifier and requires an Apple signing identity for device or distribution builds.

## Current coverage

| Area | Available in this client |
|---|---|
| Home | Daily classes, upcoming exams, pending assignments, and attendance using backend responses |
| Vault | Browse and filter loaded topic notes and files. Open server-authorized HTTPS download links |
| Planner | Weekly class creation, editing, overlap prompts and removal, basic assignment creation and completion, attendance recording |
| Insights | Recorded assessments and deterministic mastery estimates with evidence counts and confidence |
| Profile | Server-assigned Student-Vault ID, optional academic profile and sign-out |

Academic API requests require connectivity. The app keeps already loaded screen data in memory, re-reads when requested, and discards authenticated screen state when the account changes. The current client has no persistent academic cache or queued writes. Timetable entries repeat by local weekday and wall clock time. Native push, camera and uploads, grading schemes, handwriting, AI and teacher workflows have not yet been ported to mobile. Use the existing web features where available.
