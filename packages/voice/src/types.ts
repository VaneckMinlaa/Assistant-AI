export type SttResult = {
  text: string;
  confidence: number;
  engine: 'vosk' | 'offline-heuristic' | 'native' | 'voxtral';
};

export type TtsOptions = {
  language?: string;
  rate?: number;
  pitch?: number;
};

export interface SpeechToTextEngine {
  readonly name: string;
  isAvailable(): Promise<boolean>;
  start(): Promise<void>;
  stop(): Promise<SttResult>;
  cancel(): Promise<void>;
}

export interface TextToSpeechEngine {
  readonly name: string;
  speak(text: string, options?: TtsOptions): Promise<void>;
  stop(): Promise<void>;
}
