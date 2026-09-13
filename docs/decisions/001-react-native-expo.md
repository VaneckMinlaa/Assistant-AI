# ADR-001: React Native (Expo + module natif) plutôt que Flutter

## Status

Accepted

## Date

2026-07-21

## Context

Le rapport produit V.A.N.E.C.K. v2.0 proposait Flutter + code natif Android pour le service d’accessibilité. L’équipe a choisi React Native pour l’app, tout en conservant un bridge Kotlin pour le contrôle appareil.

## Options Considered

### Option A: Flutter
- Pros: UI unique, bon perf, plugins maturés
- Cons: stack Dart distincte du reste de l’écosystème TS prévu (NLU, task-engine)

### Option B: React Native bare CLI
- Pros: contrôle total du projet Android
- Cons: plus de friction tooling, upgrades RN plus lourds

### Option C: Expo (dev client / CNG) + module natif local
- Pros: productivité UI, OTA JS, config plugins, module Kotlin intégré
- Cons: nécessite un development build pour le code natif (pas Expo Go)

## Decision

We choose **Expo with a local native module** (`@vaneck/native-a11y`) because:
1. Shared TypeScript across mobile UI, NLU, and task-engine
2. AccessibilityService still lives in Kotlin where it belongs
3. Expo prebuild keeps Android project reproducible

## Consequences

- MVP requires a custom Android development build
- iOS remains out of scope (see ADR-005)
- Native changes require rebuild; JS agent logic can iterate faster
