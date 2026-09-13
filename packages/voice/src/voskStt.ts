import type { SpeechToTextEngine, SttResult } from './types';
import { OfflineHeuristicStt } from './offlineStt';

/**
 * Vosk engine placeholder — binds to NativeModules.VaneckVoice when present.
 * Model path configured via Remote Config (`vosk_model_uri`).
 */
export class VoskSttEngine implements SpeechToTextEngine {
  readonly name = 'vosk';
  private fallback = new OfflineHeuristicStt();
  private modelPath: string | null;

  constructor(modelPath?: string) {
    this.modelPath = modelPath ?? null;
  }

  async isAvailable() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NativeModules } = require('react-native');
      return !!NativeModules?.VaneckVoice?.startListening;
    } catch {
      return false;
    }
  }

  async start() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NativeModules } = require('react-native');
      if (NativeModules?.VaneckVoice?.startListening) {
        await NativeModules.VaneckVoice.startListening(this.modelPath);
        return;
      }
    } catch {
      // fall through
    }
    await this.fallback.start();
  }

  pushPartial(text: string) {
    this.fallback.pushPartial(text);
  }

  async stop(): Promise<SttResult> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NativeModules } = require('react-native');
      if (NativeModules?.VaneckVoice?.stopListening) {
        const text = await NativeModules.VaneckVoice.stopListening();
        return { text: String(text ?? ''), confidence: 90, engine: 'vosk' };
      }
    } catch {
      // fall through
    }
    return this.fallback.stop();
  }

  async cancel() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NativeModules } = require('react-native');
      await NativeModules?.VaneckVoice?.cancelListening?.();
    } catch {
      // ignore
    }
    await this.fallback.cancel();
  }
}
