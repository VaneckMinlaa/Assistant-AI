import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  integer,
  blob,
  index,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

const isoNow = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  displayName: text('display_name').notNull().default('Utilisateur'),
  locale: text('locale').notNull().default('fr-CM'),
  createdAt: text('created_at').notNull().default(isoNow),
  updatedAt: text('updated_at').notNull().default(isoNow),
});

export const contactsCache = sqliteTable(
  'contacts_cache',
  {
    id: text('id').primaryKey(),
    displayName: text('display_name').notNull(),
    phoneE164: text('phone_e164').notNull(),
    normalizedName: text('normalized_name').notNull(),
    createdAt: text('created_at').notNull().default(isoNow),
    updatedAt: text('updated_at').notNull().default(isoNow),
  },
  (t) => [
    index('idx_contacts_cache_normalized_name').on(t.normalizedName),
    uniqueIndex('idx_contacts_cache_phone').on(t.phoneE164),
  ],
);

export const conversations = sqliteTable('conversations', {
  id: text('id').primaryKey(),
  title: text('title').notNull().default('Conversation'),
  createdAt: text('created_at').notNull().default(isoNow),
  updatedAt: text('updated_at').notNull().default(isoNow),
  deletedAt: text('deleted_at'),
});

export const messages = sqliteTable(
  'messages',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['user', 'assistant', 'system'] }).notNull(),
    content: text('content').notNull(),
    createdAt: text('created_at').notNull().default(isoNow),
  },
  (t) => [index('idx_messages_conversation_id').on(t.conversationId)],
);

export const intentsLog = sqliteTable('intents_log', {
  id: text('id').primaryKey(),
  messageId: text('message_id').references(() => messages.id, {
    onDelete: 'set null',
  }),
  intent: text('intent').notNull(),
  slotsJson: text('slots_json').notNull().default('{}'),
  confidence: integer('confidence').notNull().default(0),
  rawText: text('raw_text').notNull(),
  createdAt: text('created_at').notNull().default(isoNow),
});

export const taskRuns = sqliteTable(
  'task_runs',
  {
    id: text('id').primaryKey(),
    intent: text('intent').notNull(),
    status: text('status', {
      enum: ['pending', 'running', 'awaiting_confirm', 'succeeded', 'failed', 'cancelled'],
    })
      .notNull()
      .default('pending'),
    targetApp: text('target_app'),
    slotsJson: text('slots_json').notNull().default('{}'),
    errorMessage: text('error_message'),
    createdAt: text('created_at').notNull().default(isoNow),
    updatedAt: text('updated_at').notNull().default(isoNow),
  },
  (t) => [index('idx_task_runs_status').on(t.status)],
);

export const taskSteps = sqliteTable(
  'task_steps',
  {
    id: text('id').primaryKey(),
    taskRunId: text('task_run_id')
      .notNull()
      .references(() => taskRuns.id, { onDelete: 'cascade' }),
    stepIndex: integer('step_index').notNull(),
    action: text('action').notNull(),
    status: text('status', {
      enum: ['pending', 'running', 'succeeded', 'failed', 'skipped'],
    })
      .notNull()
      .default('pending'),
    detailJson: text('detail_json').notNull().default('{}'),
    errorMessage: text('error_message'),
    createdAt: text('created_at').notNull().default(isoNow),
    updatedAt: text('updated_at').notNull().default(isoNow),
  },
  (t) => [index('idx_task_steps_task_run_id').on(t.taskRunId)],
);

export const workflows = sqliteTable('workflows', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  intent: text('intent').notNull(),
  critical: integer('critical', { mode: 'boolean' }).notNull().default(false),
  definitionJson: text('definition_json').notNull(),
  createdAt: text('created_at').notNull().default(isoNow),
  updatedAt: text('updated_at').notNull().default(isoNow),
  deletedAt: text('deleted_at'),
});

export const workflowSteps = sqliteTable(
  'workflow_steps',
  {
    id: text('id').primaryKey(),
    workflowId: text('workflow_id')
      .notNull()
      .references(() => workflows.id, { onDelete: 'cascade' }),
    stepIndex: integer('step_index').notNull(),
    action: text('action').notNull(),
    paramsJson: text('params_json').notNull().default('{}'),
  },
  (t) => [index('idx_workflow_steps_workflow_id').on(t.workflowId)],
);

export const knowledgeArticles = sqliteTable(
  'knowledge_articles',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    body: text('body').notNull(),
    locale: text('locale').notNull().default('fr-CM'),
    createdAt: text('created_at').notNull().default(isoNow),
    updatedAt: text('updated_at').notNull().default(isoNow),
  },
  (t) => [
    uniqueIndex('idx_knowledge_articles_slug').on(t.slug),
    index('idx_knowledge_articles_category').on(t.category),
  ],
);

export const embeddings = sqliteTable(
  'embeddings',
  {
    id: text('id').primaryKey(),
    articleId: text('article_id')
      .notNull()
      .references(() => knowledgeArticles.id, { onDelete: 'cascade' }),
    model: text('model').notNull().default('hash-v1'),
    vector: blob('vector', { mode: 'buffer' }).notNull(),
    createdAt: text('created_at').notNull().default(isoNow),
  },
  (t) => [index('idx_embeddings_article_id').on(t.articleId)],
);

export const permissionsAudit = sqliteTable('permissions_audit', {
  id: text('id').primaryKey(),
  permission: text('permission').notNull(),
  granted: integer('granted', { mode: 'boolean' }).notNull(),
  source: text('source').notNull().default('onboarding'),
  note: text('note'),
  createdAt: text('created_at').notNull().default(isoNow),
});

export const emergencyContacts = sqliteTable('emergency_contacts', {
  id: text('id').primaryKey(),
  displayName: text('display_name').notNull(),
  phoneE164: text('phone_e164').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull().default(isoNow),
  updatedAt: text('updated_at').notNull().default(isoNow),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedAt: text('updated_at').notNull().default(isoNow),
});

export type User = typeof users.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type TaskRun = typeof taskRuns.$inferSelect;
export type KnowledgeArticle = typeof knowledgeArticles.$inferSelect;
