# ADR-003: SQLite + Drizzle offline-first; Firebase optional

## Status

Accepted

## Date

2026-07-21

## Context

The assistant must work offline for local knowledge and task history. Cloud sync is secondary.

## Options Considered

### Option A: SQLite + Drizzle (on-device)
- Pros: offline, simple, good RN/Expo support via expo-sqlite
- Cons: no multi-device sync by default

### Option B: Firebase Firestore primary
- Pros: sync, auth, remote config
- Cons: requires network; privacy concerns for local knowledge

### Option C: WatermelonDB / Realm
- Pros: reactive sync patterns
- Cons: heavier than needed for MVP

## Decision

We choose **SQLite with Drizzle schema** as the source of truth on device. Firebase may later provide anonymous auth, Remote Config, and model downloads — never as a blocker for core agent features.

## Consequences

- Embeddings stored as BLOBs for Phase 1 RAG-light / FTS
- Migrations must be careful on user devices
- Sync, if added, is additive and consent-gated
