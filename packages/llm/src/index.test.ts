import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { disambiguateWithLlm, HeuristicLlmEngine } from './index';

describe('llm planner', () => {
  it('chains money + whatsapp message', async () => {
    const plan = await disambiguateWithLlm(
      'envoie 5000 FCFA à Paul et dis-lui que c’est pour son anniversaire',
      [new HeuristicLlmEngine()],
    );
    assert.ok(plan.steps.length >= 2);
    assert.equal(plan.steps[0].intent, 'ussd_mobile_money');
    assert.equal(plan.steps[1].intent, 'send_whatsapp_message');
    assert.equal(plan.steps[0].slots.amount, '5000');
  });

  it('falls back to single intent', async () => {
    const plan = await disambiguateWithLlm('ouvre WhatsApp', [
      new HeuristicLlmEngine(),
    ]);
    assert.equal(plan.steps[0].intent, 'open_app');
  });
});
