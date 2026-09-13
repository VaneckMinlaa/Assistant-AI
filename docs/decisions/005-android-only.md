# ADR-005: Android-only until Phase 2+

## Status

Accepted

## Date

2026-07-21

## Context

Deep UI automation is the product differentiator. iOS does not expose an equivalent AccessibilityService for third-party app control to consumer apps.

## Options Considered

### Option A: Android + iOS parity from day one
- Pros: wider TAM messaging
- Cons: iOS cannot deliver the core “control any app” promise

### Option B: Android-first agent; iOS later as limited assistant
- Pros: honest MVP; focus engineering on a11y
- Cons: dual roadmap later

## Decision

We choose **Android-only** for Phases 1–2. iOS, if pursued, would be a reduced assistant (chat + knowledge + limited Intents) without cross-app UI automation.

## Consequences

- Expo config targets Android primary
- No iOS AccessibilityService work in MVP backlog
- Marketing must not claim iOS device control
