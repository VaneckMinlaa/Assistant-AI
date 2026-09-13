import {
  parseIntent,
  helpText,
  isGreeting,
  greetingReply,
  type IntentResult,
  type IntentName,
} from '@vaneck/nlu';
import {
  disambiguateWithLlm,
  intentFromPlanStep,
  HeuristicLlmEngine,
  Phi3LlamaEngine,
  chatWithVaneck,
  isCloudChatConfigured,
  type ChatMessage,
} from '@vaneck/llm';
import {
  executeIntent,
  executeIntentChain,
  type ExecutorContext,
  type RunResult,
} from './executor';

export type PlanResult = {
  intent: IntentResult;
  reply?: string;
  run?: RunResult;
  chainLength?: number;
  engine?: string;
};

/** Actions téléphone / appareil — le reste part en conversation libre. */
const DEVICE_INTENTS: IntentName[] = [
  'open_app',
  'send_sms',
  'call_contact',
  'send_whatsapp_message',
  'ussd_mobile_money',
  'toggle_wifi',
  'toggle_bluetooth',
  'set_brightness',
  'emergency_sms',
];

function looksCompoundDevice(text: string): boolean {
  const t = text.toLowerCase();
  const hasJoin = /\b(et|puis|ensuite)\b/.test(t);
  const hasAction =
    /(?:appelle|appeler|appel|ouvre|ouvrir|envoie|envoyer|sms|whatsapp|wifi|bluetooth|ussd|money)/i.test(
      t,
    );
  return hasJoin && hasAction;
}

function isDeviceAction(intent: IntentResult): boolean {
  return DEVICE_INTENTS.includes(intent.intent) && intent.confidence >= 70;
}

export async function planAndRun(
  text: string,
  ctx: ExecutorContext,
  options: {
    useLlm?: boolean;
    chatHistory?: ChatMessage[];
    userDisplayName?: string | null;
  } = { useLlm: true },
): Promise<PlanResult> {
  const trimmed = text.trim();
  const history = options.chatHistory ?? [];
  const userCtx = { displayName: options.userDisplayName ?? null };

  if (isGreeting(trimmed)) {
    if (isCloudChatConfigured()) {
      try {
        const chat = await chatWithVaneck(trimmed, history, userCtx);
        return {
          intent: {
            intent: 'help',
            slots: {},
            confidence: 95,
            critical: false,
            rawText: trimmed,
          },
          reply: chat.reply,
          engine: chat.engine,
        };
      } catch {
        // fallback below
      }
    }
    return {
      intent: {
        intent: 'help',
        slots: {},
        confidence: 95,
        critical: false,
        rawText: trimmed,
      },
      reply: greetingReply(),
      engine: 'rules',
    };
  }

  let intent = parseIntent(trimmed);

  if (intent.intent === 'help') {
    return { intent, reply: helpText(), engine: 'rules' };
  }

  if (options.useLlm !== false && looksCompoundDevice(trimmed)) {
    const plan = await disambiguateWithLlm(trimmed, [
      new Phi3LlamaEngine(),
      new HeuristicLlmEngine(),
    ]);
    const intents = plan.steps.map(intentFromPlanStep);
    const deviceSteps = intents.filter((i) => isDeviceAction(i));
    if (deviceSteps.length > 1) {
      const run = await executeIntentChain(deviceSteps, ctx);
      return {
        intent: deviceSteps[0],
        run,
        reply: run.message,
        chainLength: deviceSteps.length,
        engine: plan.engine,
      };
    }
    if (deviceSteps.length === 1) {
      intent = deviceSteps[0];
    }
  }

  if (isDeviceAction(intent)) {
    const run = await executeIntent(intent, ctx);
    return { intent, run, reply: run.message, chainLength: 1, engine: 'rules' };
  }

  // Sujets locaux CM : base locale si pas de cloud ; sinon conversation mondiale.
  if (intent.intent === 'query_knowledge' && intent.confidence >= 80) {
    if (!isCloudChatConfigured()) {
      const run = await executeIntent(intent, ctx);
      if (run.ok && !/rien trouvé|reformulez/i.test(run.message)) {
        return {
          intent,
          run,
          reply: run.message,
          chainLength: 1,
          engine: 'rules',
        };
      }
    }
  }

  // Dialogue humain (blagues, réconfort, recherches, code, culture…)
  const chat = await chatWithVaneck(trimmed, history, userCtx);
  return {
    intent: {
      intent: intent.intent === 'query_knowledge' ? 'query_knowledge' : 'unknown',
      slots: intent.slots,
      confidence: 60,
      critical: false,
      rawText: trimmed,
    },
    reply: chat.reply,
    engine: chat.engine,
  };
}
