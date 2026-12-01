# Tikko: current status

The single source of truth for what is live right now. Update it whenever a version or
over-the-air (OTA) update ships, or prices, keywords or links change. For history, see
`CHANGELOG.md`.

_Last updated: 2026-11-29_

## Live versions
| | |
|---|---|
| App Store version | **1.0.1** (iOS) |
| Last OTA update | **2026-11-29** to channel `production` (runtime version 1.0.1): quick notification buttons log in the background; buttons picked per hour; recap waits for the last check-in; "Nice!" and "Good night" end on Today |
| OTA reaches | 1.0.1 builds only. Version 1.0 has no OTA support |
| Next version | **1.0.2** created in App Store Connect, not submitted. TestFlight build of 1 Dec 2026: emoji box, press-and-hold menu and blinking work; sleeping Tikko not yet checked. Sharing: iOS only offers "Save Image" and sends a photo when it gets a real image, which needs native code, so a new local module `modules/share-image` was added. **Needs one more build** before submitting 1.0.2. Until then the TestFlight build falls back to sharing the file (works with recent contacts; shows "Save to Files"); that fallback goes out by OTA. Failures show in PostHog as `share_failed` (with `as_image`). Listing: support and privacy URLs changed to gettikko.com |
| EAS builds | Free plan: limited builds per month (renews on the 1st). Batch changes; see "Saving builds" in AGENTS.md |
| Bundle ID / Apple ID | `com.dhruvmanek.tikk` / `6835830059` |

## Prices (RevenueCat entitlement `premium`, offering `default`)
| Plan | Product ID | Price | Trial |
|---|---|---|---|
| Yearly | `tikko_premium_yearly` | $39.99/year | 3 days free (new subscribers) |
| Monthly | `tikko_premium_monthly` | $4.99/month | none |

Hard paywall: the app can't be used without a subscription or trial. Offer codes can be
redeemed from "Have a code?" on the paywall.

## App Store listing (English, U.S.)
- **Name:** Tikko: Hourly Time Tracker
- **Subtitle:** Focus & Habit Check-ins
- **Keywords:** `productivity,screen,distraction,log,diary,journal,procrastination,routine,detox,adhd,study,audit`
- **Spanish (Mexico) keywords:** `tiempo,productividad,hábitos,rutina,enfoque,pantalla,registro,horas,diario,estudio,planificador`
- **Category:** Productivity (secondary: Health & Fitness)
- Full listing text and screenshots: `docs/app-store.md`, `docs/store/screenshots/`

## Links
- Privacy policy: https://gettikko.com/privacy
- Support: https://gettikko.com/support
- Terms of use: Apple standard EULA, https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
- Support email: tikko.app.help@gmail.com
- App Store: https://apps.apple.com/app/id6835830059

## Analytics and subscriptions
- PostHog (US host): onboarding funnel, check-ins, paywall and trial events. Acquisition source is `heard_from` on `onboarding_completed`.
- RevenueCat: subscriptions; the acquisition source is saved as **Media source**; linked to PostHog via `$posthogUserId`.
