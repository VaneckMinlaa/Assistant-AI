# V.A.N.E.C.K. — Assistant IA Mobile (Mono-repo)

V.A.N.E.C.K. (Virtual Assistant Neuronal d’Entraide et de Connaissances Kamerounaises) est un agent IA mobile autonome construit avec React Native (Expo). Il comprend la voix et le texte, exécute des actions sur le téléphone via un service d’accessibilité et peut appeler des APIs LLM externes.

---

## Objectifs

- Offrir un assistant conversationnel local capable d’exécuter des actions (accessibilité Android), fournir des réponses, et se connecter à des LLMs pour améliorer les interactions.
- Privilegier l’exécution côté client (pas de backend obligatoire) tout en permettant des intégrations cloud.

---

## Stack

- Framework mobile : Expo / React Native
- Langage : TypeScript / JavaScript
- Modules natifs : AccessibilityService (Kotlin) pour Android
- Intégrations LLM : Mistral / Groq / OpenAI (optionnel via variables d’environnement)

---

## Prérequis

- Node.js 18+
- Yarn / npm
- Expo CLI
- Android Studio (si vous testez l’AccessibilityService natif)

---

## Installation et démarrage

1. Installer les dépendances :

```bash
npm install
# ou
pnpm install
```

2. Lancer Expo (Metro) :

```bash
npm run start
# ou
pnpm start
```

3. Sur téléphone physique : scanner le QR dans Expo Go (même réseau Wi‑Fi). Pour l’accès aux modules natifs (AccessibilityService), vous devez construire un dev client / build local.

---

## Configuration des clés LLM (optionnel)

Dans `apps/mobile/.env` ou `apps/mobile/.env.local` :

```env
EXPO_PUBLIC_VANACK_LLM_API_KEY=ta_cle_mistral
EXPO_PUBLIC_VANACK_LLM_BASE_URL=https://api.mistral.ai/v1
EXPO_PUBLIC_VANACK_LLM_MODEL=mistral-medium-2508
```

Redémarrer Metro après modification.

---

## Modules importants

- `apps/mobile/` : application Expo (UI)
- `packages/` : logique agent (NLU, engine, voix)
- `packages/native-a11y/` : module Kotlin AccessibilityService
- `docs/` : ADRs, spécifications, checklist Play

---

## Développement natif (Android) — AccessibilityService

Pour tester le service natif :

1. Builder un dev client ou un build local (Expo prebuild ou EAS) incluant le module natif.
2. Installer l’APK sur l’appareil.
3. Activer le service d’accessibilité dans les paramètres Android.

---

## Tests

- Tests unitaires : `npm test` ou configuration Jest selon packages
- E2E : config spécifique si nécessaire (detox / Appium)

---

## Contribution

1. Fork → branche feature/...
2. Respecter les linters et pré-commit hooks
3. Documenter les ADRs dans `docs/decisions`

---

## Licence

Ajoutez un fichier `LICENSE` si vous souhaitez préciser la licence (MIT, Apache‑2.0…).

---

## Contact

Ouvre une issue pour toute question ou demande d’aide.