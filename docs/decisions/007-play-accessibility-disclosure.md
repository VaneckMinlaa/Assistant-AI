# ADR-007: Play Store Accessibility disclosure (assistive use)

## Status

Accepted

## Date

2026-07-21

## Context

Google Play restricts AccessibilityService usage. Apps must declare a permitted use case, obtain informed consent, and must not use a11y for undisclosed surveillance or ad scraping.

## Options Considered

### Option A: Ship without special disclosure
- Pros: faster
- Cons: rejection / removal risk

### Option B: Declare assistive automation with transparent UX
- Pros: aligns with product (elderly, low literacy, motor/visual assistance)
- Cons: requires careful copy, privacy policy, and permission UX

## Decision

We choose **explicit assistive-use declaration**:
1. Onboarding explains what the service can see/do and how to disable it
2. Privacy policy covers a11y tree processing (on-device)
3. No cloud upload of UI trees without separate consent
4. Play Console declaration matches actual behavior

## Consequences

- Checklist in `docs/specs/play-accessibility-checklist.md`
- permissions_audit table records consent timestamps
- Feature flags can disable a11y automation if policy changes
