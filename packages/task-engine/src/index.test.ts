import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseIntent } from '@vaneck/nlu';
import {
  executeIntent,
  findWorkflow,
  type DeviceBridge,
  type ExecutorContext,
} from './executor';

function mockBridge(overrides: Partial<DeviceBridge> = {}): DeviceBridge {
  return {
    isAccessibilityEnabled: async () => true,
    openAccessibilitySettings: async () => {},
    launchApp: async () => true,
    sendSms: async () => true,
    dial: async () => true,
    dialUssd: async () => true,
    toggleWifi: async () => true,
    toggleBluetooth: async () => true,
    setBrightness: async () => true,
    dumpUiTree: async () => [],
    performClick: async () => true,
    setText: async () => true,
    ...overrides,
  };
}

function mockCtx(overrides: Partial<ExecutorContext> = {}): ExecutorContext {
  return {
    bridge: mockBridge(),
    resolveContact: async (name) => ({ name, phone: '+237600000000' }),
    searchKnowledge: async () => [
      { title: 'Ndolé', body: 'Recette…', score: 1 },
    ],
    getEmergencyContacts: async () => [
      { name: 'Maman', phone: '+237611111111' },
    ],
    getLocationSmsSuffix: async () => ' GPS: 0,0',
    requestConfirmation: async () => true,
    ...overrides,
  };
}

describe('task-engine', () => {
  it('has workflow for each core intent', () => {
    for (const intent of [
      'open_app',
      'send_sms',
      'call_contact',
      'ussd_mobile_money',
      'toggle_wifi',
      'query_knowledge',
      'emergency_sms',
    ] as const) {
      assert.ok(findWorkflow(intent), intent);
    }
  });

  it('opens app', async () => {
    const intent = parseIntent('ouvre WhatsApp');
    const result = await executeIntent(intent, mockCtx());
    assert.equal(result.ok, true);
    assert.match(result.message, /ouverte/i);
  });

  it('cancels critical money when confirmation denied', async () => {
    const intent = parseIntent('envoie 5000 FCFA à Paul');
    const result = await executeIntent(
      intent,
      mockCtx({ requestConfirmation: async () => false }),
    );
    assert.equal(result.ok, false);
    assert.match(result.message, /annul/i);
  });

  it('answers knowledge', async () => {
    const intent = parseIntent('explique le ndolé');
    const result = await executeIntent(intent, mockCtx());
    assert.equal(result.ok, true);
    assert.match(result.message, /Ndolé/);
  });

  it('executes intent chain', async () => {
    const { executeIntentChain } = await import('./executor');
    const money = parseIntent('envoie 5000 FCFA à Paul');
    const wa = parseIntent(
      'envoie un message sur whatsapp à Paul que joyeux anniversaire',
    );
    // force whatsapp slots
    wa.intent = 'send_whatsapp_message';
    wa.slots = { contact: 'Paul', message: 'joyeux anniversaire' };
    const result = await executeIntentChain([money, wa], mockCtx());
    assert.equal(result.ok, true);
    assert.ok(result.stepsCompleted >= 2);
  });
});
