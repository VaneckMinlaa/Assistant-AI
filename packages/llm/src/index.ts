import {
  parseIntent,
  type IntentName,
  type IntentResult,
} from '@vaneck/nlu';

const ALLOWED: IntentName[] = [
  'open_app',
  'send_sms',
  'call_contact',
  'send_whatsapp_message',
  'ussd_mobile_money',
  'toggle_wifi',
  'toggle_bluetooth',
  'set_brightness',
  'query_knowledge',
  'emergency_sms',
  'help',
  'unknown',
];

export type LlmPlanStep = {
  intent: IntentName;
  slots: Record<string, string>;
  critical: boolean;
};

export type LlmPlan = {
  steps: LlmPlanStep[];
  rationale: string;
  engine: 'phi3-local' | 'heuristic-llm' | 'rules';
  confidence: number;
};

export type LlmEngine = {
  readonly name: string;
  isReady(): Promise<boolean>;
  completeJson(prompt: string): Promise<string>;
};

/**
 * Phi-3 via llama.cpp placeholder.
 * When NativeModules.VaneckLlm is linked (dev client + GGUF), inference runs on-device.
 */
export class Phi3LlamaEngine implements LlmEngine {
  readonly name = 'phi3-local';
  constructor(private modelPath?: string) {}

  async isReady() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NativeModules } = require('react-native');
      return !!NativeModules?.VaneckLlm?.complete;
    } catch {
      return false;
    }
  }

  async completeJson(prompt: string): Promise<string> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { NativeModules } = require('react-native');
      if (NativeModules?.VaneckLlm?.complete) {
        return String(
          await NativeModules.VaneckLlm.complete(prompt, this.modelPath ?? ''),
        );
      }
    } catch {
      // fall through
    }
    throw new Error('Phi-3 native runtime unavailable');
  }
}

/** Deterministic “LLM-shaped” planner for ambiguous FR commands (offline Phase 2). */
export class HeuristicLlmEngine implements LlmEngine {
  readonly name = 'heuristic-llm';

  async isReady() {
    return true;
  }

  async completeJson(prompt: string): Promise<string> {
    const userIdx = prompt.toLowerCase().lastIndexOf('texte utilisateur:');
    const text =
      userIdx >= 0
        ? prompt.slice(userIdx + 'texte utilisateur:'.length).trim()
        : prompt;
    const lower = text.toLowerCase();
    const steps: LlmPlanStep[] = [];

    const money = text.match(
      /(?:envoie|envoyer|transfert)\s+(\d[\d\s]*)\s*(?:fcfa)?\s*(?:a|à)?\s*([a-zA-ZÀ-ÿ]+)/i,
    );
    if (money) {
      steps.push({
        intent: 'ussd_mobile_money',
        slots: {
          amount: money[1].replace(/\s/g, ''),
          beneficiary: money[2],
          ussd: '#150#',
        },
        critical: true,
      });
    }

    const wa = text.match(
      /(?:dis|dire|message|previen|prévien)[^\n]*?(?:a|à)?\s*([a-zA-ZÀ-ÿ]+)?[^\n]*(?:que|:)\s*(.+)/i,
    );
    const waSimple = text.match(
      /(?:et\s+)?(?:dis[- ]lui|dis[- ]lui que|previen[- ]le|préviens[- ]le)\s+(.+)/i,
    );
    if (wa) {
      steps.push({
        intent: 'send_whatsapp_message',
        slots: {
          contact: wa[1] || money?.[2] || 'contact',
          message: (wa[2] || '').trim(),
        },
        critical: false,
      });
    } else if (waSimple && money) {
      steps.push({
        intent: 'send_whatsapp_message',
        slots: {
          contact: money[2],
          message: waSimple[1].trim(),
        },
        critical: false,
      });
    }

    if (!steps.length) {
      const single = parseIntent(text);
      steps.push({
        intent: single.intent,
        slots: single.slots,
        critical: single.critical,
      });
    }

    return JSON.stringify({
      steps,
      rationale: 'heuristic offline disambiguation',
      confidence: steps.length > 1 ? 80 : 60,
    });
  }
}

function safeParsePlan(raw: string): LlmPlan | null {
  try {
    const parsed = JSON.parse(raw) as {
      steps?: LlmPlanStep[];
      rationale?: string;
      confidence?: number;
    };
    if (!parsed.steps?.length) return null;
    const steps = parsed.steps
      .filter((s) => ALLOWED.includes(s.intent))
      .map((s) => ({
        intent: s.intent,
        slots: s.slots ?? {},
        critical: !!s.critical,
      }));
    if (!steps.length) return null;
    return {
      steps,
      rationale: parsed.rationale ?? '',
      engine: 'heuristic-llm',
      confidence: parsed.confidence ?? 50,
    };
  } catch {
    return null;
  }
}

export async function disambiguateWithLlm(
  text: string,
  engines: LlmEngine[] = [new Phi3LlamaEngine(), new HeuristicLlmEngine()],
): Promise<LlmPlan> {
  const prompt = [
    'Tu es le planificateur V.A.N.E.C.K. Réponds en JSON {steps:[{intent,slots,critical}],rationale,confidence}.',
    'Intents autorisés uniquement:',
    ALLOWED.join(', '),
    'Texte utilisateur:',
    text,
  ].join('\n');

  for (const engine of engines) {
    if (!(await engine.isReady())) continue;
    try {
      const raw = await engine.completeJson(prompt);
      const plan = safeParsePlan(raw);
      if (plan) {
        return {
          ...plan,
          engine: engine.name === 'phi3-local' ? 'phi3-local' : 'heuristic-llm',
        };
      }
    } catch {
      // try next engine
    }
  }

  const fallback = parseIntent(text);
  return {
    steps: [
      {
        intent: fallback.intent,
        slots: fallback.slots,
        critical: fallback.critical,
      },
    ],
    rationale: 'rules fallback',
    engine: 'rules',
    confidence: fallback.confidence,
  };
}

export function intentFromPlanStep(step: LlmPlanStep): IntentResult {
  return {
    intent: step.intent,
    slots: step.slots,
    confidence: 80,
    critical: step.critical,
    rawText: '',
  };
}

export { ALLOWED as ALLOWED_INTENTS };
export {
  chatWithVaneck,
  isCloudChatConfigured,
  offlineConversationalReply,
  getChatConfig,
  type ChatMessage,
} from './chat';

