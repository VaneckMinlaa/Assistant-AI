/** Config voix cloud (Mistral Voxtral) — même clé possible que le chat. */

function readEnv(name: string): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const v = (typeof process !== 'undefined' && (process as any).env?.[name]) || '';
    return v ? String(v) : '';
  } catch {
    return '';
  }
}

export function getVoiceConfig() {
  const apiKey =
    readEnv('EXPO_PUBLIC_VANACK_VOICE_API_KEY') ||
    readEnv('EXPO_PUBLIC_VANACK_LLM_API_KEY') ||
    readEnv('EXPO_PUBLIC_MISTRAL_API_KEY') ||
    readEnv('EXPO_PUBLIC_OPENAI_API_KEY');

  const baseUrl = (
    readEnv('EXPO_PUBLIC_VANACK_VOICE_BASE_URL') ||
    readEnv('EXPO_PUBLIC_VANACK_LLM_BASE_URL') ||
    'https://api.mistral.ai/v1'
  ).replace(/\/$/, '');

  const sttModel =
    readEnv('EXPO_PUBLIC_VANACK_STT_MODEL') || 'voxtral-mini-latest';
  const ttsModel =
    readEnv('EXPO_PUBLIC_VANACK_TTS_MODEL') || 'voxtral-mini-tts-2603';
  /** Voix FR naturelle — voir presets Mistral (fr_marie_*, gb_jane_*, …). */
  const ttsVoice =
    readEnv('EXPO_PUBLIC_VANACK_TTS_VOICE') || 'fr_marie_neutral';

  return { apiKey, baseUrl, sttModel, ttsModel, ttsVoice };
}

export function isCloudVoiceConfigured(): boolean {
  return !!getVoiceConfig().apiKey;
}
