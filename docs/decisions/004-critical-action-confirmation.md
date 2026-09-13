# ADR-004: Mandatory confirmation for critical actions

## Status

Accepted

## Date

2026-07-21

## Context

The agent can send money (USSD / Mobile Money), SMS SOS, delete data, and manipulate finance-related UIs. Autonomous confirmation of PIN/OTP would be catastrophic for trust and store policy.

## Options Considered

### Option A: Fully autonomous including PIN entry
- Pros: “magical” UX
- Cons: unacceptable security and legal risk

### Option B: Confirm only above a money threshold
- Pros: fewer prompts
- Cons: still risky; ambiguous thresholds

### Option C: Hard gate for all critical classes
- Pros: clear mental model; auditable
- Cons: extra tap/voice confirm

## Decision

We choose a **hard confirmation gate** for action classes: `money_transfer`, `ussd_mobile_money`, `emergency_sms`, `destructive`, and any workflow marked `critical: true`. Confirmation is biometric, system dialog, or explicit voice phrase handled in RN — never auto-filled PIN by the a11y service.

## Consequences

- Task executor pauses on `confirm` steps
- Audit log stores confirmation outcome
- Demo/learning modes must inherit the same gate
