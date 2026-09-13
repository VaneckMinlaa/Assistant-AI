# Modèle de données V.A.N.E.C.K. (SQLite)

Source of truth : [`packages/db/src/schema.ts`](../../packages/db/src/schema.ts)

## Principes

- Clés primaires UUID (texte)
- Horodatages ISO-8601 UTC (`created_at`, `updated_at`)
- Soft delete (`deleted_at`) sur `conversations` et `workflows`
- Index sur FK et filtres fréquents (`task_runs.status`, `messages.conversation_id`)
- FTS5 sur la connaissance locale (`knowledge_fts`)

## Tables

| Table | Rôle |
|-------|------|
| `users` | Profil local |
| `contacts_cache` | Résolution nom → téléphone |
| `conversations` / `messages` | Historique chat |
| `intents_log` | Intentions détectées |
| `task_runs` / `task_steps` | Exécutions agent |
| `workflows` / `workflow_steps` | Routines / templates |
| `knowledge_articles` | Base de connaissances |
| `embeddings` | Vecteurs RAG (Phase 1: optionnel) |
| `permissions_audit` | Consentements |
| `emergency_contacts` | Contacts SOS (max 3 côté app) |
| `settings` | Préférences clé/valeur JSON |

## Relations

```mermaid
erDiagram
  conversations ||--o{ messages : has
  messages ||--o| intents_log : may_have
  task_runs ||--o{ task_steps : has
  workflows ||--o{ workflow_steps : has
  knowledge_articles ||--o{ embeddings : has
```

## Seed

Contenu initial : `packages/db/src/seed.ts` (marchés, admin, cuisine, santé, Mobile Money).
