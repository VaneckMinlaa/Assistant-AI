import type { TextToSpeechEngine, TtsOptions } from './types';

/** Piper TTS adapter — uses expo-speech until Piper native binary is shipped. */
export class PiperTtsEngine implements TextToSpeechEngine {
  readonly name = 'piper';

  async speak(text: string, options: TtsOptions = {}) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Speech = require('expo-speech');
      await new Promise<void>((resolve, reject) => {
        Speech.speak(text.replace(/\*\*/g, ''), {
          language: options.language ?? 'fr-FR',
          rate: options.rate ?? 0.95,
          pitch: options.pitch ?? 1.0,
          onDone: () => resolve(),
          onStopped: () => resolve(),
          onError: (e: unknown) => reject(e),
        });
      });
    } catch {
      // no-op if expo-speech missing (unit tests)
    }
  }

  async stop() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Speech = require('expo-speech');
      Speech.stop();
    } catch {
      // ignore
    }
  }
}
