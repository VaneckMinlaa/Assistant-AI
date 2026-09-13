import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { OfflineHeuristicStt, PiperTtsEngine } from './index';

describe('voice', () => {
  it('returns transcript from heuristic STT', async () => {
    const stt = new OfflineHeuristicStt();
    await stt.start();
    stt.pushPartial('ouvre WhatsApp');
    const r = await stt.stop();
    assert.equal(r.text, 'ouvre WhatsApp');
    assert.ok(r.confidence > 0);
  });

  it('tts speak does not throw without expo-speech', async () => {
    const tts = new PiperTtsEngine();
    await tts.speak('Bonjour VANECK');
  });
});
