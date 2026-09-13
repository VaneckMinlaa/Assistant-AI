import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseIntent } from './index';

describe('parseIntent', () => {
  it('detects open_app', () => {
    const r = parseIntent('ouvre WhatsApp');
    assert.equal(r.intent, 'open_app');
    assert.equal(r.slots.packageName, 'com.whatsapp');
  });

  it('detects critical money transfer', () => {
    const r = parseIntent('envoie 5000 FCFA à Paul');
    assert.equal(r.intent, 'ussd_mobile_money');
    assert.equal(r.critical, true);
    assert.equal(r.slots.amount, '5000');
  });

  it('detects emergency', () => {
    const r = parseIntent('SOS je suis en danger');
    assert.equal(r.intent, 'emergency_sms');
    assert.equal(r.critical, true);
  });

  it('detects wifi toggle off', () => {
    const r = parseIntent('désactive le wifi');
    assert.equal(r.intent, 'toggle_wifi');
    assert.equal(r.slots.enabled, 'false');
  });

  it('falls back to knowledge for domain topics', () => {
    const r = parseIntent('parle-moi du ndolé');
    assert.equal(r.intent, 'query_knowledge');
  });

  it('falls back to unknown for small talk', () => {
    const r = parseIntent('azerty inconnu xyz');
    assert.equal(r.intent, 'unknown');
  });

  it('detects call with Appel (without e)', () => {
    const r = parseIntent('Appel Eric');
    assert.equal(r.intent, 'call_contact');
    assert.equal(r.slots.contact.toLowerCase(), 'eric');
  });

  it('treats ? as help', () => {
    const r = parseIntent('?');
    assert.equal(r.intent, 'help');
  });
});
