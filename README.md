# V.A.N.E.C.K.

**V**irtual **A**ssistant **N**euronal d’**E**ntraide et de **C**onnaissances **K**amerounaises

Agent IA Android autonome (React Native / Expo) qui comprend la voix ou le texte et agit sur le téléphone via le service d’accessibilité.

## Structure

```
apps/mobile/           # Application Expo (React Native) — UI
packages/*             # Logique agent TypeScript (NLU, LLM, voice, task-engine…)
packages/native-a11y/  # Module Kotlin AccessibilityService
docs/decisions/        # Architecture Decision Records
docs/specs/            # Modèle de données, Play Store, privacy
```

**Pas de backend Python dans ce dépôt.** L’« agent » tourne sur le téléphone (packages TS) et appelle éventuellement des APIs cloud (Mistral / Groq) via `EXPO_PUBLIC_*`.

## Démarrage

```bash
npm install
```

### Expo Go — téléphone **et** émulateur

```bash
# 1) (optionnel) lancer l’AVD Pixel_10_Pro_XL
npm run emulator

# 2) Metro + QR LAN (physique) + adb reverse (émulateur)
npm run start:go
```

- **Téléphone physique** : même Wi‑Fi que le PC, Expo Go **SDK 57**, scanner le QR.
- **Émulateur** : s’ouvre automatiquement via `exp://127.0.0.1:8081` (adb reverse).

Android (dev client requis pour le module natif a11y) :

```bash
npm run android --workspace=mobile
```

## Conversation libre (référence mondiale)

Sans clé API, V.A.N.E.C.K. exécute les actions téléphone (règles) et a un dialogue minimal.
Avec une clé **Mistral** (ou Groq / OpenAI), elle converse comme un humain : blagues, réconfort, recherches, code, culture mondiale.

Dans `apps/mobile/.env.local` :

```bash
EXPO_PUBLIC_VANACK_LLM_API_KEY=ta_cle_mistral
EXPO_PUBLIC_VANACK_LLM_BASE_URL=https://api.mistral.ai/v1
EXPO_PUBLIC_VANACK_LLM_MODEL=mistral-medium-2508
```

Puis redémarre Metro (`npm run start:go`). Clé : https://console.mistral.ai/

### Auth Google (Clerk) — optionnel

Par défaut **désactivée** (`EXPO_PUBLIC_CLERK_ENABLED=0`) pour éviter un crash Hermes dans Expo Go.

Pour l’activer :

```bash
EXPO_PUBLIC_CLERK_ENABLED=1
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_…
```

Puis redémarre Metro. Expo Go **SDK 57** requis.

### Voix (Voxtral)

Avec la même clé Mistral :
- **STT** (micro) → `voxtral-mini-latest`
- **TTS** (réponses parlées) → `voxtral-mini-tts-2603` + voix `fr_marie_neutral`

MIC → parle → STOP → transcription cloud → réponse (texte + voix).
Sans clé : démo locale / `expo-speech`.

## Documentation

- [ADRs](docs/decisions/)
- [Modèle de données](docs/specs/data-model.md)
- [Checklist Play Accessibility](docs/specs/play-accessibility-checklist.md)
