import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REMOTE_CONFIG,
  LocalDefaultsBackend,
  RemoteConfigService,
} from './index';

describe('remote-config', () => {
  it('loads defaults', async () => {
    const svc = new RemoteConfigService([new LocalDefaultsBackend()]);
    const values = await svc.refresh();
    assert.equal(values.feature_voice, true);
    assert.ok(values.models.length >= 3);
    assert.equal(values.workflow_packs_version, DEFAULT_REMOTE_CONFIG.workflow_packs_version);
  });

  it('detects model update', async () => {
    const svc = new RemoteConfigService([new LocalDefaultsBackend()]);
    await svc.refresh();
    const update = svc.needsModelUpdate('phi3-gguf', '0.9.0');
    assert.ok(update);
    assert.equal(update.kind, 'phi3-gguf');
    assert.equal(svc.needsModelUpdate('phi3-gguf', update.version), null);
  });
});
