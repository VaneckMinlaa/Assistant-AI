# ADR-006: Hybrid NLU — deterministic intents then on-device LLM

## Status

Accepted

## Date

2026-07-21

## Context

Natural language must map to executable workflows. Shipping a full on-device LLM (Phi-3-mini) in Phase 1 inflates APK size and QA surface.

## Options Considered

### Option A: Cloud LLM only
- Pros: high language quality
- Cons: offline failure; privacy; cost

### Option B: On-device LLM from day one
- Pros: flexible understanding
- Cons: size, latency, hallucinated actions

### Option C: Deterministic intent rules Phase 1 + LLM Phase 2
- Pros: predictable actions; small APK; easy tests
- Cons: limited freestyle language until Phase 2

## Decision

We choose **deterministic French/English intent matching** for Phase 1 (`@vaneck/nlu`). Ambiguous utterances fall back to clarification prompts. Phase 2 adds Phi-3-mini / llama.cpp for slot filling and multi-step planning, still constrained by the task-engine allowlist.

## Consequences

- Intent catalog is versioned and tested
- LLM never invents new critical action types without allowlist
- STT/TTS (Vosk/Piper) arrive in Phase 2 alongside LLM
