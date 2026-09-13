import type { SpeechToTextEngine, SttResult } from './types';

/** Offline heuristic STT used when cloud / Vosk are unavailable. */
export class OfflineHeuristicStt implements SpeechToTextEngine {
  readonly name = 'offline-heuristic';
  private buffer = '';

  async isAvailable() {
    return true;
  }

  async start() {
    this.buffer = '';
  }

  pushPartial(text: string) {
    this.buffer = text;
  }

  async stop(): Promise<SttResult> {
    const text = this.buffer.trim();
    this.buffer = '';
    return {
      text,
      confidence: text ? 70 : 0,
      engine: 'offline-heuristic',
    };
  }

  async cancel() {
    this.buffer = '';
  }
}
