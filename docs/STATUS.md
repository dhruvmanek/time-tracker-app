# Tikko: current status

The single source of truth for what is live right now. Update it whenever a version or
over-the-air (OTA) update ships, or prices, keywords or links change. For history, see
`CHANGELOG.md`.

_Last updated: 2026-12-02_

## Live versions
| | |
|---|---|
| App Store version | **1.0.2** (iOS), live since 2026-12-02 |
| Last OTA update | **2026-12-01** to channel `production` (runtime version 1.0.2): sharing falls back to sharing the PNG file; Share button no longer sticks; picture made ahead of time. Users get it on their second launch of 1.0.2 |
| OTA reaches | 1.0.2 builds only (runtime follows the app version). 1.0.1 users get these changes by updating from the App Store |
| Next version | None started. Sleeping Tikko still to be checked on a real phone (JS-only, fix by OTA if needed) |
| Waiting for a build | `modules/share-image` (share as a real image: "Save Image", WhatsApp search). Already in the code with a fallback; goes into the next build with the next major update. |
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
