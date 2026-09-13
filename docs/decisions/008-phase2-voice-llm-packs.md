# ADR-008: Phase 2 — Voice, LLM planner, multi-app packs, Remote Config

## Status

Accepted

## Date

2026-07-21

## Context

Phase 1 shipped deterministic NLU and single-intent workflows. Phase 2 must add speech, ambiguous multi-step planning, versioned UI packs, and remote model flags without breaking offline defaults.

## Options Considered

### Option A: Cloud-only STT/LLM
- Pros: quality
- Cons: breaks offline promise for Cameroon connectivity

### Option B: On-device Vosk + Piper + Phi-3 (llama.cpp) with JS adapters first
- Pros: offline path; Expo Go usable via adapters; native swap-in later
- Cons: full GGUF/Vosk binaries need a development build

## Decision

We choose **adapters + native hooks**:
1. `@vaneck/voice` — Vosk STT + Piper TTS interfaces; Expo Speech TTS fallback; heuristic STT until VaneckVoice native is linked
2. `@vaneck/llm` — Phi-3/llama.cpp hook + heuristic JSON planner for compound FR commands
3. `@vaneck/workflow-packs` — WhatsApp / Orange Money / Facebook / OM→WhatsApp packs
4. `@vaneck/remote-config` — Firebase RC backend + local defaults for model URIs and feature flags
5. Task-engine `planAndRun` uses LLM when confidence is low or the utterance looks compound

## Consequences

- Expo Go can demo Phase 2 flows (TTS, multi-app plan, packs soft-UI)
- Production quality voice/LLM requires downloading models listed in Remote Config into a dev/production Android build
- Critical confirmations remain mandatory (ADR-004)
