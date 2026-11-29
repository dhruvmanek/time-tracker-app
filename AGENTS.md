This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Start here (every session)

1. Pull the latest from GitHub first: `git pull`.
2. Read `docs/STATUS.md`: the live App Store version, last OTA update, prices, keywords and
   links. Don't rely on older notes or memory for these.
3. When something ships or one of those facts changes, update `docs/STATUS.md` along with
   `CHANGELOG.md`.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Saving builds (EAS free plan)

The EAS free plan gives a limited number of builds per month. Before asking for a build:

- **Only native changes need a build:** a new package with native code, a new file in `modules/`,
  app.json plugins/permissions/icon, or a new version number. Everything else (screens, text,
  logic in `src/`) can ship with `eas update` instead, for free.
- **Batch:** collect every native change for a version into one build, and say clearly
  what still needs a build in `docs/STATUS.md`.
- **Test JS fixes on TestFlight with OTA:** `runtimeVersion` follows the app version, so an
  `eas update --channel production` made while the App Store has an older version only reaches
  TestFlight builds of the new version. Fix, update, re-test, with no new build.
- Run typecheck, lint and a web-preview check before any build, so a build isn't wasted.

## Changelog (required for every change that ships)

Whenever you make a change that will reach users (an App Store version or an `eas update`),
add a bullet under `## Unreleased` in `CHANGELOG.md` in plain language: what a user would notice.
Bold the area when it touches **Onboarding**, **Paywall**, **Pricing**, **Notifications** or **Listing**.
When a release ships, rename `## Unreleased` to the version and date (for example
`## 1.0.2 (2026-12-03)`) or `## OTA (2026-12-03)` for an over-the-air update, and start a new empty
`## Unreleased`. Marketing and analytics agents rely on this file, so never skip it.
