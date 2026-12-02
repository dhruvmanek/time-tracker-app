# Changelog

What changed in each release of Tikko, newest first. Marketing and analytics agents read this
file to connect changes in the numbers (installs, trials, conversion) to what shipped, so keep
it accurate.

Format: one section per App Store version or over-the-air (OTA) update, with the date it went
live and plain-language bullets that say what a user would notice. Mark anything that touches
onboarding, the paywall, pricing, notifications, or the App Store listing, because those move
the numbers.

## Unreleased

## 1.0.2 (2026-12-02)
- **Onboarding:** new "What should Tikko call you?" step right after the welcome (optional). Tikko uses your name on Today, in the recap and in the weekly note.
- **Notifications:** new weekly note every Sunday at 7:30 PM (so it never arrives together with a check-in): "Your week with Tikko is ready".
- "Share my day" on the evening recap and "Share my week" on the weekly note: a story-sized picture (focus score, hour strip, Tikko) shared as an image to Instagram, WhatsApp and more. It never shows your name or typed details.
- Tikko points out your own patterns on Today, e.g. "Heads up: 8 PM–11 PM is usually TV & games. Book tonight?" (only after seeing it 3+ times).
- Add your own activities from the check-in screen or Settings → My activities: a name, an emoji from 24 choices or "Or type your own" (that box opens the emoji keyboard and only accepts emoji), and whether it counts as focus, other or distracted. They also appear on the notification buttons.
- Recap: title uses your name, and a "Your dream" line links today's focus hours to what you said you'd do with time back.
- Settings: "Your name" and "My activities". Insights (last 7 days) links to the weekly note.
- Privacy policy updated (name, own activities, sharing, weekly note).
- Today: Tikko blinks every few seconds, and falls asleep (nightcap) once the last check-in of the day is logged.
- Check-in: press and hold any activity to change how it counts (focus / other / distracted) or hide it; your own activities can be edited or removed there. Hidden ones come back in Settings → My activities.
- Sharing: the picture is shared as a PNG file (works with recent contacts and "Save to Files"; WhatsApp search and "Save Image" can fail until the next build adds real-image sharing). The picture is made as soon as the card is ready, and the Share button never gets stuck after visiting another app (delivered by OTA on 1 Dec to the 1.0.2 build).
- **Paywall:** "Have an offer code? Redeem it" is now a clear button under the plans (it was a tiny link).

## OTA (2026-11-29)
- **Notifications:** the quick buttons (e.g. "Deep work") now log the hour without opening Tikko, so you stay where you were. "Something else…" still opens the app.
- **Notifications:** the 3 buttons are now picked for each hour from what you usually do at that time (e.g. Exercise at 3 PM if you exercise then), and update after every log. The in-app check-in's "Your usuals" works the same way.
- The "See today's recap" button on Today now waits until the last check-in of the day is logged.
- After "Nice!" on the "Hour logged" screen and "Good night, Tikko" on the recap, you land on Today.

## OTA (2026-11-27)
- "Rate Tikko" in Settings now opens the App Store review page.
- App Store listing links (privacy policy and support) now point to gettikko.com.

## 1.0.1 (2026-11-25)
- **Onboarding:** new "Where did you hear about Tikko?" step (attribution).
- **Ratings:** the rating prompt can now appear after a 4–5 day rating on the evening recap.
- **Paywall:** offer code redemption.
- Insights and the Day page use three-colour bars (focus / other / distracted) instead of one colour per activity.
- Over-the-air updates enabled.
- **Listing:** new App Store screenshots; keywords updated.

## 1.0 (2026-11-26 public release; built 2026-11-16 to 2026-11-24)
- Hourly check-ins with one-tap logging from the notification; 14+ activities including Sleep & naps and Hobbies & music.
- Day timeline, insights, evening recap ("Your day with Tikko") with one suggestion for tomorrow.
- Tikko mascot with moods; streaks.
- **Onboarding:** personal quiz and "years of your life" moment.
- **Paywall:** hard paywall, $39.99/year with 3-day trial or $4.99/month (RevenueCat).
- In-app privacy policy and terms.
- Anonymous analytics (PostHog).
