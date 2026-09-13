import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getPack, interpolatePack, PACKS } from './index';

describe('workflow-packs', () => {
  it('includes WhatsApp, OM, Facebook packs', () => {
    assert.ok(PACKS.some((p) => p.app === 'whatsapp'));
    assert.ok(PACKS.some((p) => p.app === 'orange_money'));
    assert.ok(PACKS.some((p) => p.app === 'facebook'));
  });

  it('interpolates slots', () => {
    const pack = getPack('om-then-whatsapp');
    assert.ok(pack);
    const url = interpolatePack('https://wa.me/{{phoneDigits}}', {
      phoneDigits: '237670000001',
    });
    assert.equal(url, 'https://wa.me/237670000001');
  });
});
