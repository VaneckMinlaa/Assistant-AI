# Play Store — Accessibility checklist (V.A.N.E.C.K.)

See ADR-007.

## Declaration

- [ ] Play Console → App content → Accessibility: declare **assistive** use (device control for users who need voice/hands-free help)
- [ ] Description matches real behavior (UI tree read + gestures for user-requested tasks only)
- [ ] No undisclosed data collection from accessibility events

## In-app consent

- [ ] Onboarding explains what the service can see/do
- [ ] How to disable (Settings → Accessibility) is shown before enabling
- [ ] Consent timestamp stored in `permissions_audit`
- [ ] Critical actions always confirm (ADR-004)

## Privacy policy

- [ ] State that UI trees are processed **on-device**
- [ ] State that cloud upload of screen content requires separate consent (default: never in Phase 1)
- [ ] List SMS, phone, location permissions and SOS behavior
- [ ] Contact / DPO email for Cameroon users

## Technical

- [ ] `android:description` string is clear (see `vaneck_a11y_description`)
- [ ] Service `exported=false` + `BIND_ACCESSIBILITY_SERVICE`
- [ ] No PIN/OTP auto-fill for Mobile Money
- [ ] Kill switch / feature flag to disable a11y automation if policy changes

## QA before submit

- [ ] Fresh install → onboarding → enable service → run 10 workflows
- [ ] Disable service → app degrades gracefully
- [ ] SOS confirmation cancel path
- [ ] Money USSD confirmation cancel path
