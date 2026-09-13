import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { KNOWLEDGE_SEED, CREATE_TABLES_SQL } from './index';

describe('db seed', () => {
  it('includes core Cameroon knowledge articles', () => {
    assert.ok(KNOWLEDGE_SEED.length >= 5);
    assert.ok(KNOWLEDGE_SEED.some((a) => a.category === 'marches'));
    assert.ok(KNOWLEDGE_SEED.some((a) => a.category === 'mobile_money'));
  });

  it('exports bootstrap SQL', () => {
    assert.match(CREATE_TABLES_SQL, /CREATE TABLE IF NOT EXISTS knowledge_articles/);
    assert.match(CREATE_TABLES_SQL, /CREATE TABLE IF NOT EXISTS task_runs/);
  });
});
