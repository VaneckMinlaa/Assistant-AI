# ADR-002: AccessibilityService as UI automation engine

## Status

Accepted

## Date

2026-07-21

## Context

V.A.N.E.C.K. must manipulate third-party apps (WhatsApp, Orange Money, settings) without partner APIs. Android AccessibilityService can read the UI tree and simulate gestures.

## Options Considered

### Option A: Partner / official APIs only
- Pros: stable, policy-friendly
- Cons: WhatsApp and Mobile Money lack the needed public automation APIs for MVP

### Option B: AccessibilityService UI automation
- Pros: works across apps; official Android API; assistive-use path on Play Store
- Cons: brittle selectors when UIs change; strict Play Store disclosure

### Option C: Root / ADB instrumentation
- Pros: powerful
- Cons: not shippable to consumer Play Store users

## Decision

We choose **AccessibilityService** for cross-app control at MVP, with:
1. Explicit user opt-in onboarding
2. Deterministic workflows with versioned selectors
3. Critical-action confirmation (ADR-004)

## Consequences

- Must maintain workflow packs per app version
- Must publish clear accessibility disclosure (ADR-007)
- Prefer Intent/USSD shortcuts when available to reduce UI fragility
