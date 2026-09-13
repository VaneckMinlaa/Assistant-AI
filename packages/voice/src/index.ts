/**
 * Voice stack — Voxtral (Mistral) cloud + Vosk / expo-speech fallbacks.
 */

export type {
  SttResult,
  TtsOptions,
  SpeechToTextEngine,
  TextToSpeechEngine,
} from './types';

export { getVoiceConfig, isCloudVoiceConfigured } from './config';
export { mistralTranscribe, mistralSynthesizeSpeech } from './mistralAudio';
export { OfflineHeuristicStt } from './offlineStt';
export { PiperTtsEngine } from './piperTts';
export { VoskSttEngine } from './voskStt';
export { VoxtralSttEngine, VoxtralTtsEngine } from './voxtral';

import type { SpeechToTextEngine, TextToSpeechEngine } from './types';
import { isCloudVoiceConfigured } from './config';
import { PiperTtsEngine } from './piperTts';
import { VoskSttEngine } from './voskStt';
import { VoxtralSttEngine, VoxtralTtsEngine } from './voxtral';

export class VoiceFacade {
  constructor(
    public stt: SpeechToTextEngine & { pushPartial?: (text: string) => void } = createDefaultStt(),
    public tts: TextToSpeechEngine = createDefaultTts(),
  ) {}

  async speakReply(text: string) {
    await this.tts.speak(text);
  }
}

function createDefaultStt() {
  return isCloudVoiceConfigured() ? new VoxtralSttEngine() : new VoskSttEngine();
}

function createDefaultTts() {
  return isCloudVoiceConfigured() ? new VoxtralTtsEngine() : new PiperTtsEngine();
}

export const defaultVoice = new VoiceFacade();

/** Recrée la façade après chargement des env (hot reload). */
export function resetDefaultVoice() {
  defaultVoice.stt = createDefaultStt();
  defaultVoice.tts = createDefaultTts();
  return defaultVoice;
}
