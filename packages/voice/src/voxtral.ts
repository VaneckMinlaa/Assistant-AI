import type { SpeechToTextEngine, TextToSpeechEngine, SttResult, TtsOptions } from './types';
import { isCloudVoiceConfigured } from './config';
import { mistralSynthesizeSpeech, mistralTranscribe } from './mistralAudio';
import { OfflineHeuristicStt } from './offlineStt';
import { PiperTtsEngine } from './piperTts';

/** expo-av a été retiré du SDK 57 — on utilise expo-audio (présent dans Expo Go). */
type ExpoAudioMod = {
  AudioModule: {
    AudioRecorder: new (options: unknown) => {
      uri: string | null;
      prepareToRecordAsync: (opts?: unknown) => Promise<void>;
      record: () => void;
      stop: () => Promise<void>;
    };
  };
  RecordingPresets: { HIGH_QUALITY: unknown };
  setAudioModeAsync: (mode: Record<string, unknown>) => Promise<void>;
  requestRecordingPermissionsAsync: () => Promise<{ granted: boolean; status: string }>;
  createAudioPlayer: (
    source: { uri: string } | string,
  ) => {
    play: () => void;
    release: () => void;
    addListener: (
      event: string,
      cb: (status: { didJustFinish?: boolean; playing?: boolean }) => void,
    ) => { remove: () => void };
  };
};

function hasExpoAudioNative(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requireOptionalNativeModule } = require('expo-modules-core');
    return !!requireOptionalNativeModule('ExpoAudio');
  } catch {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NativeModules } = require('react-native');
      return !!NativeModules?.ExpoAudio;
    } catch {
      return false;
    }
  }
}

function loadExpoAudio(): ExpoAudioMod | null {
  // Évite require() si le natif manque (sinon LogBox « Cannot find native module »)
  if (!hasExpoAudioNative()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-audio') as ExpoAudioMod;
  } catch {
    return null;
  }
}

function loadFileSystem(): {
  cacheDirectory: string | null;
  writeAsStringAsync: (
    path: string,
    data: string,
    opts: { encoding: string },
  ) => Promise<void>;
  EncodingType?: { Base64: string };
  deleteAsync: (path: string, opts?: { idempotent?: boolean }) => Promise<void>;
} | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-file-system/legacy');
  } catch {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('expo-file-system');
    } catch {
      return null;
    }
  }
}

type RecorderHandle = {
  uri: string | null;
  prepareToRecordAsync: (opts?: unknown) => Promise<void>;
  record: () => void;
  stop: () => Promise<void>;
};

/** STT cloud : micro → Voxtral transcription. */
export class VoxtralSttEngine implements SpeechToTextEngine {
  readonly name = 'voxtral';
  private recorder: RecorderHandle | null = null;
  private fallback = new OfflineHeuristicStt();
  private overrideText: string | null = null;

  async isAvailable() {
    return isCloudVoiceConfigured() && !!loadExpoAudio();
  }

  async start() {
    this.overrideText = null;
    const audio = loadExpoAudio();
    if (!audio || !isCloudVoiceConfigured()) {
      await this.fallback.start();
      return;
    }

    const perm = await audio.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Permission micro refusée');
    }

    await audio.setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    });

    const recorder = new audio.AudioModule.AudioRecorder(
      audio.RecordingPresets.HIGH_QUALITY,
    );
    await recorder.prepareToRecordAsync();
    recorder.record();
    this.recorder = recorder;
  }

  pushPartial(text: string) {
    this.overrideText = text;
    this.fallback.pushPartial(text);
  }

  async stop(): Promise<SttResult> {
    if (this.overrideText?.trim()) {
      const text = this.overrideText.trim();
      this.overrideText = null;
      await this.cancelRecordingOnly();
      return { text, confidence: 85, engine: 'voxtral' };
    }

    if (!this.recorder) {
      return this.fallback.stop();
    }

    try {
      await this.recorder.stop();
      const uri = this.recorder.uri;
      this.recorder = null;
      if (!uri) {
        return { text: '', confidence: 0, engine: 'voxtral' };
      }
      const ext = uri.toLowerCase().includes('.wav') ? 'wav' : 'm4a';
      const text = await mistralTranscribe(
        uri,
        ext === 'wav' ? 'audio/wav' : 'audio/m4a',
        `vaneck.${ext}`,
      );
      return { text, confidence: 92, engine: 'voxtral' };
    } catch (err) {
      this.recorder = null;
      throw err;
    }
  }

  private async cancelRecordingOnly() {
    if (!this.recorder) return;
    try {
      await this.recorder.stop();
    } catch {
      // ignore
    }
    this.recorder = null;
  }

  async cancel() {
    this.overrideText = null;
    await this.cancelRecordingOnly();
    await this.fallback.cancel();
  }
}

/** TTS cloud Voxtral + repli expo-speech. */
export class VoxtralTtsEngine implements TextToSpeechEngine {
  readonly name = 'voxtral';
  private fallback = new PiperTtsEngine();
  private player: { release: () => void } | null = null;

  async speak(text: string, options: TtsOptions = {}) {
    if (!isCloudVoiceConfigured()) {
      await this.fallback.speak(text, options);
      return;
    }

    try {
      const audio = loadExpoAudio();
      const fs = loadFileSystem();
      if (!audio || !fs?.cacheDirectory) {
        await this.fallback.speak(text, options);
        return;
      }

      await this.stop();

      const { base64, format } = await mistralSynthesizeSpeech(text);
      const path = `${fs.cacheDirectory}vaneck-tts-${Date.now()}.${format}`;
      const encoding = fs.EncodingType?.Base64 ?? 'base64';
      await fs.writeAsStringAsync(path, base64, { encoding });

      await audio.setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
      });

      const player = audio.createAudioPlayer({ uri: path });
      this.player = player;

      await new Promise<void>((resolve, reject) => {
        const sub = player.addListener('playbackStatusUpdate', (status) => {
          if (status?.didJustFinish) {
            sub.remove();
            resolve();
          }
        });
        try {
          player.play();
        } catch (e) {
          sub.remove();
          reject(e);
        }
      });

      player.release();
      this.player = null;
      await fs.deleteAsync(path, { idempotent: true }).catch(() => undefined);
    } catch {
      await this.fallback.speak(text, options);
    }
  }

  async stop() {
    try {
      this.player?.release();
      this.player = null;
    } catch {
      // ignore
    }
    await this.fallback.stop();
  }
}
