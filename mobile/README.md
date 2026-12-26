# Student-Vault mobile

The native Student Central Hub uses Expo SDK 58 and React Native. Expo Router provides five destinations, links into the app, and Android back navigation. Clerk Account Portal handles authentication through a platform browser session and Clerk stores tokens via Expo SecureStore. Mobile requests use the same authenticated Fastify API and PostgreSQL records as the web app.

Expo gives this project native navigation, secure device storage, and Android and iOS build configuration while keeping the existing React/Vite client intact. Capacitor would reuse more UI code, but the existing pages and PWA depend on browser navigation and storage. The native client shares API types and imports the existing platform-neutral GuruGraph rules.

## Local development

1. From `mobile/`, run `npm ci` and copy `.env.example` to `.env.local`.
2. Provide the **publishable** key for the same Clerk instance as the backend and the HTTPS API origin. Keep secret keys in the backend. Register `com.studentvault.app` for Android and iOS in Clerk Native applications, enable the Native API, and configure the callback `com.studentvault.app://callback` for the selected instance. Use an isolated Clerk development instance and synthetic accounts for verification.
3. Apply the Prisma migrations on a verified test environment, then run `npx expo run:android` with the Android SDK and a device or emulator. Expo Go alone does not verify the app’s registered authentication callback.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run bundle:android` from `mobile/`. The Android bundle command exports JavaScript and assets. An installable APK requires a native build.

For EAS, the app is linked to the existing Expo project from `mobile/`. Use `npx eas-cli build --platform android --profile preview` for a signed APK or `--profile production` for an Android App Bundle. To install an APK on an attached emulator or device, use `adb install -r <path-to-apk>`.

## Mobile verification and iOS release

The Android `preview` build for commit `6f70749` completed successfully as a signed APK: [download the APK](https://expo.dev/artifacts/eas/GyqN7Pq9_wrMKVc7Cjg8aOCM9mqjbayNxt1whnNaNjg.apk) ([EAS build details](https://expo.dev/accounts/risheeth_23/projects/student-vault/builds/90fa0f3a-f81a-460a-b889-d3c2d7e23edf)). GitHub-hosted Android emulator run [51925948831](https://github.com/risheeth26233/student-vault/actions/runs/51925948831) verified the APK checksum, installed it, launched Student-Vault, and passed the signed-out sign-in and account-creation screen assertions. Install it on an Android emulator or device with `adb install -r <path-to-apk>`. The signed-out Android smoke flow is `npm run e2e:android` from `mobile/` and requires the Maestro CLI, an Android emulator/device, and the APK installed first. It does not exercise authenticated API calls, session restoration, student data persistence, or sign-out. The GitHub Actions workflow `.github/workflows/android-emulator-smoke.yml` runs this flow on a temporary Linux Android emulator. It has manual APK URL and SHA-256 inputs; it never creates a test bypass or submits credentials.

The `ios-simulator` profile builds an unsigned simulator app without Apple Developer signing credentials. From `mobile/`, run `npx eas-cli build --platform ios --profile ios-simulator`. The simulator build is not verified yet because the Expo CLI is not authenticated on this machine. A local iOS simulator cannot run on Windows because it requires macOS and Xcode; the Expo cloud simulator session service is separate from builds and may require a paid plan. Do not upgrade or start a paid session without authorization.

For an iPhone device build, use `npx eas-cli build --platform ios --profile production`; EAS will need an Apple Developer account and signing credentials. TestFlight distribution uses `npx eas-cli submit --platform ios` after creating the App Store Connect app and providing the required Apple account access. Apple Developer membership is paid; no purchase or TestFlight submission is part of this setup.

Clerk and backend verification must use the configured Clerk native application and a real account. The public readiness check is read-only; requests to academic endpoints without a Clerk token must be rejected. Automated tests must not disable or bypass Clerk. Without a dedicated synthetic test account, the authenticated workspace and full live API flow cannot be exercised end to end.

## Android release configuration

The preview build must receive `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` for the matching Clerk instance and `EXPO_PUBLIC_API_URL=https://student-vault-467y.onrender.com`. Register the Android package and iOS bundle identifier `com.studentvault.app` in Clerk Native applications, enable the Native API, and configure the `com.studentvault.app://callback` redirect. API secrets remain server-side. A successful Android JavaScript export is not an APK.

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
