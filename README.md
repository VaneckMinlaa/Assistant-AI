# V.A.N.E.C.K. — assistant IA mobile

V.A.N.E.C.K. (*Virtual Assistant Neuronal d'Entraide et de Connaissances Kamerounaises*) est un assistant mobile Android qui comprend la voix et le texte en français et en anglais, puis agit sur le téléphone à la place de l'utilisateur grâce au service d'accessibilité Android : ouvrir une application, remplir un écran, lancer un parcours Mobile Money ou envoyer un SMS d'urgence. Il fonctionne sans backend obligatoire ; les modèles de langage externes (Mistral, Groq, OpenAI) sont optionnels.

## Architecture

```mermaid
flowchart LR
    user[Voix ou texte] --> voice[voice<br/>STT / TTS]
    voice --> nlu[nlu<br/>intentions FR / EN]
    nlu -->|ambigu| llm[llm<br/>Mistral, Groq, OpenAI]
    nlu --> engine[task-engine<br/>planification, exécution]
    llm --> engine
    engine --> packs[workflow-packs<br/>parcours par application]
    engine -->|action critique| confirm{Confirmation<br/>biométrie, dialogue,<br/>phrase vocale}
    confirm --> a11y[native-a11y<br/>AccessibilityService Kotlin]
    engine --> db[(db<br/>SQLite + Drizzle)]
```

| Paquet | Rôle |
| --- | --- |
| `apps/mobile` | Application Expo : accueil, chat, voix, SOS, réglages, onboarding, connexion (Clerk, optionnelle) |
| `packages/nlu` | Reconnaissance d'intentions déterministe en français et en anglais ; demande de précision si la phrase est ambiguë |
| `packages/llm` | Client de chat compatible OpenAI (Mistral, Groq, OpenAI) |
| `packages/task-engine` | Planificateur et exécuteur ; seules les actions d'une liste autorisée peuvent être lancées |
| `packages/workflow-packs` | Parcours décrits par des sélecteurs d'écran (texte, identifiant de vue, description) |
| `packages/native-a11y` | Module natif Kotlin et plugin Expo pour l'AccessibilityService |
| `packages/voice` | Reconnaissance vocale (hors ligne ou Mistral) et synthèse vocale (Piper) |
| `packages/db` | Historique et données locales, SQLite et Drizzle ORM |
| `packages/remote-config` | Configuration distante |

**Sécurité :** les transferts d'argent, codes USSD Mobile Money, SMS d'urgence et actions destructrices demandent une confirmation explicite (biométrie, dialogue système ou phrase vocale). Le service d'accessibilité ne saisit jamais un code PIN tout seul. Voir [docs/decisions/004-critical-action-confirmation.md](docs/decisions/004-critical-action-confirmation.md).

**Pile technique :** Expo SDK 57, React Native 0.86, TypeScript, Kotlin (AccessibilityService), SQLite et Drizzle ORM, Clerk, workspaces npm.

## Prérequis

- Node.js 20 ou plus récent, npm
- Android Studio et un appareil ou émulateur Android : le service d'accessibilité demande un build natif, Expo Go ne suffit pas.

## Démarrage

```bash
npm install
npm run android     # build de développement natif et installation sur l'appareil
npm start           # les fois suivantes
```

Puis activer le service d'accessibilité V.A.N.E.C.K. dans les paramètres Android.

Sous Windows, `npm run emulator` démarre l'émulateur Android et `npm run start:go` lance Expo Go pour l'interface seule, sans module natif.

## Configuration

Variables à placer dans `apps/mobile/.env.local`, toutes optionnelles. Redémarrer Metro après modification.

| Variable | Rôle |
| --- | --- |
| `EXPO_PUBLIC_VANACK_LLM_API_KEY`, `_BASE_URL`, `_MODEL` | Modèle de langage principal (par exemple Mistral) |
| `EXPO_PUBLIC_MISTRAL_API_KEY`, `EXPO_PUBLIC_GROQ_API_KEY`, `EXPO_PUBLIC_OPENAI_API_KEY` | Clés par fournisseur |
| `EXPO_PUBLIC_VANACK_VOICE_API_KEY`, `_BASE_URL`, `EXPO_PUBLIC_VANACK_STT_MODEL`, `_TTS_MODEL`, `_TTS_VOICE` | Voix |
| `EXPO_PUBLIC_CLERK_ENABLED`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Connexion par Clerk |

```env
EXPO_PUBLIC_VANACK_LLM_API_KEY=ta_cle_mistral
EXPO_PUBLIC_VANACK_LLM_BASE_URL=https://api.mistral.ai/v1
EXPO_PUBLIC_VANACK_LLM_MODEL=mistral-medium-2508
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm start` | Serveur Metro |
| `npm run android` | Build natif et lancement Android |
| `npm test` | Tests de tous les paquets (`node --test` avec tsx) |
| `npm run typecheck` | Vérification TypeScript de tous les paquets |

## Documentation

- Décisions d'architecture : [docs/decisions/](docs/decisions/) (Expo, service d'accessibilité, SQLite hors ligne, confirmation des actions critiques, Android seulement, NLU hybride, déclaration Play Store, phase 2 voix et LLM)
- Modèle de données : [docs/specs/data-model.md](docs/specs/data-model.md)
- Publication sur Google Play : [docs/specs/play-accessibility-checklist.md](docs/specs/play-accessibility-checklist.md), [projet de politique de confidentialité](docs/specs/privacy-policy-draft.md)

## Auteur

Vaneck Minla'a Dongmo Mintidem, étudiant ingénieur à l'Université de Technologie de Troyes, orienté DevOps et Cloud.
