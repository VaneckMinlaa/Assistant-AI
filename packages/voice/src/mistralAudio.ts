import { getVoiceConfig } from './config';

/**
 * Appels HTTP Mistral Audio (transcription + speech).
 * Compatible Expo Go / RN via fetch + FormData { uri }.
 */

export async function mistralTranscribe(
  fileUri: string,
  mimeType = 'audio/m4a',
  fileName = 'recording.m4a',
): Promise<string> {
  const { apiKey, baseUrl, sttModel } = getVoiceConfig();
  if (!apiKey) throw new Error('Clé API voix manquante');

  const form = new FormData();
  form.append('file', {
    uri: fileUri,
    type: mimeType,
    name: fileName,
  } as unknown as Blob);
  form.append('model', sttModel);
  form.append('language', 'fr');

  const res = await fetch(`${baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`STT HTTP ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = (await res.json()) as { text?: string };
  const text = (data.text ?? '').trim();
  if (!text) throw new Error('Transcription vide');
  return text;
}

export async function mistralSynthesizeSpeech(text: string): Promise<{
  base64: string;
  format: string;
}> {
  const { apiKey, baseUrl, ttsModel, ttsVoice } = getVoiceConfig();
  if (!apiKey) throw new Error('Clé API voix manquante');

  const clean = text.replace(/\*\*/g, '').replace(/`/g, '').trim();
  if (!clean) throw new Error('Texte TTS vide');

  const res = await fetch(`${baseUrl}/audio/speech`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      model: ttsModel,
      input: clean.slice(0, 4000),
      voice_id: ttsVoice,
      response_format: 'mp3',
    }),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`TTS HTTP ${res.status}: ${err.slice(0, 200)}`);
  }

  const contentType = res.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    const data = (await res.json()) as { audio_data?: string; audio?: string };
    const base64 = data.audio_data || data.audio;
    if (!base64) throw new Error('Réponse TTS sans audio_data');
    return { base64, format: 'mp3' };
  }

  // Réponse binaire (style OpenAI)
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  // btoa available in RN Hermes
  const base64 = globalThis.btoa(binary);
  return { base64, format: 'mp3' };
}
