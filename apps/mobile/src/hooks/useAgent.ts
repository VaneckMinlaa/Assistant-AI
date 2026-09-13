import { useCallback, useEffect, useRef, useState } from 'react';
import { planAndRun } from '@vaneck/task-engine';
import { isCloudChatConfigured, type ChatMessage } from '@vaneck/llm';
import {
  defaultVoice,
  resetDefaultVoice,
  isCloudVoiceConfigured,
  VoskSttEngine,
  VoxtralSttEngine,
} from '@vaneck/voice';
import { defaultRemoteConfig } from '@vaneck/remote-config';
import { createExecutorContext } from '../agent/bridge';
import { formatUserFacingError } from '../agent/formatError';
import { sanitizeAssistantText, clampAssistantReply } from '../agent/sanitizeMessage';
import { uuid, type LocalMessage } from '../agent/localStore';

type ConfirmState = {
  summary: string;
  resolve: (value: boolean) => void;
} | null;

type SttEngine = (VoskSttEngine | VoxtralSttEngine) & {
  pushPartial: (text: string) => void;
};

function createStt(voskUri?: string): SttEngine {
  if (isCloudVoiceConfigured()) return new VoxtralSttEngine();
  return new VoskSttEngine(voskUri);
}

export function useAgent(userDisplayName: string | null = null) {
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [remoteInfo, setRemoteInfo] = useState('RC: defaults');
  const [cloudVoice, setCloudVoice] = useState(false);
  const stepsRef = useRef<string[]>([]);
  const messagesRef = useRef<LocalMessage[]>([]);
  const userNameRef = useRef<string | null>(userDisplayName);
  const sttRef = useRef<SttEngine>(createStt());

  useEffect(() => {
    userNameRef.current = userDisplayName;
  }, [userDisplayName]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    void (async () => {
      resetDefaultVoice();
      const voiceOn = isCloudVoiceConfigured();
      setCloudVoice(voiceOn);
      const values = await defaultRemoteConfig.refresh();
      sttRef.current = createStt(values.vosk_model_uri);
      setRemoteInfo(
        `RC v${values.workflow_packs_version} · voix=${voiceOn ? 'voxtral' : values.feature_voice} · llm=${values.feature_llm} · chat=${isCloudChatConfigured() ? 'cloud' : 'off'}`,
      );
    })();
  }, []);

  const requestConfirmation = useCallback((summary: string) => {
    return new Promise<boolean>((resolve) => {
      setConfirm({ summary, resolve });
    });
  }, []);

  const answerConfirm = useCallback((ok: boolean) => {
    setConfirm((current) => {
      current?.resolve(ok);
      return null;
    });
  }, []);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;

      setMessages((prev) => [
        ...prev,
        { id: uuid(), role: 'user', content: trimmed },
      ]);
      setBusy(true);
      stepsRef.current = [];

      try {
        const cfg = defaultRemoteConfig.get();
        const ctx = createExecutorContext(requestConfirmation, (i, action, status) => {
          stepsRef.current.push(`${i + 1}. ${action} → ${status}`);
        });
        const chatHistory: ChatMessage[] = messagesRef.current
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .slice(-12)
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          }));
        const result = await planAndRun(trimmed, ctx, {
          useLlm: cfg.feature_llm,
          chatHistory,
          userDisplayName: userNameRef.current,
        });
        const reply = clampAssistantReply(
          sanitizeAssistantText(
            result.reply ?? result.run?.message ?? 'Action terminée.',
          ),
        );
        const metaParts = [
          result.intent ? `intent: ${result.intent.intent}` : null,
          result.engine ? `engine: ${result.engine}` : null,
          result.chainLength && result.chainLength > 1
            ? `chain: ${result.chainLength}`
            : null,
        ].filter(Boolean);
        setMessages((prev) => [
          ...prev,
          {
            id: uuid(),
            role: 'assistant',
            content: reply,
            meta: metaParts.join(' · ') || undefined,
          },
        ]);
        if (ttsEnabled && cfg.feature_voice) {
          void defaultVoice.speakReply(reply);
        }
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: uuid(),
            role: 'assistant',
            content: formatUserFacingError(err, 'chat'),
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy, requestConfirmation, ttsEnabled],
  );

  const startVoice = useCallback(async () => {
    if (busy || listening) return;
    setListening(true);
    try {
      await sttRef.current.start();
    } catch (err) {
      setListening(false);
      setMessages((prev) => [
        ...prev,
        {
          id: uuid(),
          role: 'assistant',
          content: formatUserFacingError(err, 'mic'),
        },
      ]);
    }
  }, [busy, listening]);

  const stopVoice = useCallback(
    async (dictatedText?: string) => {
      try {
        if (dictatedText) {
          sttRef.current.pushPartial(dictatedText);
        }
        const result = await sttRef.current.stop();
        setListening(false);
        if (result.text.trim()) {
          await send(result.text);
        }
      } catch (err) {
        setListening(false);
        setMessages((prev) => [
          ...prev,
          {
            id: uuid(),
            role: 'assistant',
            content: formatUserFacingError(err, 'dictation'),
          },
        ]);
      }
    },
    [send],
  );

  return {
    messages,
    busy,
    listening,
    ttsEnabled,
    setTtsEnabled,
    remoteInfo,
    cloudVoice,
    send,
    confirm,
    answerConfirm,
    startVoice,
    stopVoice,
  };
}
