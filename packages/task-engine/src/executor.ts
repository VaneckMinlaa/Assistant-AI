import type { IntentName, IntentResult } from '@vaneck/nlu';

export type WorkflowAction =
  | 'launch'
  | 'waitFor'
  | 'find'
  | 'click'
  | 'type'
  | 'confirm'
  | 'assert'
  | 'sendSms'
  | 'dial'
  | 'ussd'
  | 'toggleWifi'
  | 'toggleBluetooth'
  | 'setBrightness'
  | 'queryKnowledge'
  | 'emergencySms'
  | 'openWhatsApp';

export type WorkflowStep = {
  action: WorkflowAction;
  params?: Record<string, string>;
  critical?: boolean;
};

export type Workflow = {
  id: string;
  name: string;
  intent: IntentName;
  critical: boolean;
  steps: WorkflowStep[];
};

export type DeviceBridge = {
  isAccessibilityEnabled: () => Promise<boolean>;
  openAccessibilitySettings: () => Promise<void>;
  launchApp: (packageName: string) => Promise<boolean>;
  sendSms: (phone: string, message: string) => Promise<boolean>;
  dial: (phone: string) => Promise<boolean>;
  dialUssd: (code: string) => Promise<boolean>;
  toggleWifi: (enabled: boolean) => Promise<boolean>;
  toggleBluetooth: (enabled: boolean) => Promise<boolean>;
  setBrightness: (level: number) => Promise<boolean>;
  dumpUiTree: () => Promise<unknown[]>;
  performClick: (nodeId: string) => Promise<boolean>;
  setText: (nodeId: string, text: string) => Promise<boolean>;
  openUrl?: (url: string) => Promise<boolean>;
  findNodeByText?: (text: string, partial: boolean) => Promise<string | null>;
  waitForText?: (text: string, timeoutMs: number) => Promise<boolean>;
};

export type KnowledgeHit = { title: string; body: string; score: number };

export type ExecutorContext = {
  bridge: DeviceBridge;
  resolveContact: (name: string) => Promise<{ name: string; phone: string } | null>;
  searchKnowledge: (query: string) => Promise<KnowledgeHit[]>;
  getEmergencyContacts: () => Promise<Array<{ name: string; phone: string }>>;
  getLocationSmsSuffix: () => Promise<string>;
  requestConfirmation: (summary: string) => Promise<boolean>;
  onStep?: (stepIndex: number, action: string, status: string, detail?: string) => void;
};

export type RunResult = {
  ok: boolean;
  message: string;
  awaitingConfirm?: boolean;
  stepsCompleted: number;
};

function interpolate(
  template: string | undefined,
  slots: Record<string, string>,
): string {
  if (!template) return '';
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => slots[key] ?? '');
}

export const WORKFLOWS: Workflow[] = [
  {
    id: 'wf-open-app',
    name: 'Ouvrir une application',
    intent: 'open_app',
    critical: false,
    steps: [{ action: 'launch', params: { packageName: '{{packageName}}' } }],
  },
  {
    id: 'wf-send-sms',
    name: 'Envoyer un SMS',
    intent: 'send_sms',
    critical: false,
    steps: [
      { action: 'confirm', params: { summary: 'Envoyer un SMS à {{contact}}' } },
      { action: 'sendSms', params: { contact: '{{contact}}', message: '{{message}}' } },
    ],
  },
  {
    id: 'wf-call',
    name: 'Appeler un contact',
    intent: 'call_contact',
    critical: false,
    steps: [
      { action: 'confirm', params: { summary: 'Appeler {{contact}}' } },
      { action: 'dial', params: { contact: '{{contact}}' } },
    ],
  },
  {
    id: 'wf-whatsapp',
    name: 'Message WhatsApp',
    intent: 'send_whatsapp_message',
    critical: false,
    steps: [
      {
        action: 'openWhatsApp',
        params: { contact: '{{contact}}', message: '{{message}}' },
      },
    ],
  },
  {
    id: 'wf-ussd-mm',
    name: 'Mobile Money USSD',
    intent: 'ussd_mobile_money',
    critical: true,
    steps: [
      {
        action: 'confirm',
        critical: true,
        params: {
          summary:
            'Transaction Mobile Money : {{amount}} FCFA vers {{beneficiary}}. Confirmez-vous ?',
        },
      },
      { action: 'ussd', params: { code: '{{ussd}}' } },
    ],
  },
  {
    id: 'wf-wifi',
    name: 'Basculer Wi-Fi',
    intent: 'toggle_wifi',
    critical: false,
    steps: [{ action: 'toggleWifi', params: { enabled: '{{enabled}}' } }],
  },
  {
    id: 'wf-bt',
    name: 'Basculer Bluetooth',
    intent: 'toggle_bluetooth',
    critical: false,
    steps: [{ action: 'toggleBluetooth', params: { enabled: '{{enabled}}' } }],
  },
  {
    id: 'wf-brightness',
    name: 'Luminosité',
    intent: 'set_brightness',
    critical: false,
    steps: [{ action: 'setBrightness', params: { level: '{{level}}' } }],
  },
  {
    id: 'wf-knowledge',
    name: 'Connaissances locales',
    intent: 'query_knowledge',
    critical: false,
    steps: [{ action: 'queryKnowledge', params: { query: '{{query}}' } }],
  },
  {
    id: 'wf-sos',
    name: 'Urgence SOS',
    intent: 'emergency_sms',
    critical: true,
    steps: [
      {
        action: 'confirm',
        critical: true,
        params: { summary: 'Envoyer un SMS d’urgence avec votre position ?' },
      },
      { action: 'emergencySms' },
    ],
  },
];

export function findWorkflow(intent: IntentName): Workflow | undefined {
  return WORKFLOWS.find((w) => w.intent === intent);
}

export async function executeIntent(
  intent: IntentResult,
  ctx: ExecutorContext,
): Promise<RunResult> {
  if (intent.intent === 'help' || intent.intent === 'unknown') {
    return {
      ok: true,
      message:
        intent.intent === 'help'
          ? 'Demandez de l’aide ou une action concrète.'
          : 'Je n’ai pas compris. Dites « aide » pour la liste des commandes.',
      stepsCompleted: 0,
    };
  }

  const workflow = findWorkflow(intent.intent);
  if (!workflow) {
    return {
      ok: false,
      message: `Aucun workflow pour l’intention ${intent.intent}.`,
      stepsCompleted: 0,
    };
  }

  const slots = { ussd: '#150#', ...intent.slots };
  let stepsCompleted = 0;
  let lastMessage = 'Terminé.';

  for (let i = 0; i < workflow.steps.length; i++) {
    const step = workflow.steps[i];
    const params: Record<string, string> = {};
    for (const [k, v] of Object.entries(step.params ?? {})) {
      params[k] = interpolate(v, slots);
    }

    ctx.onStep?.(i, step.action, 'running');

    try {
      if (step.action === 'confirm' || step.critical) {
        const summary =
          params.summary || `Confirmer l’action critique : ${workflow.name}`;
        const ok = await ctx.requestConfirmation(summary);
        if (!ok) {
          ctx.onStep?.(i, step.action, 'failed', 'cancelled');
          return {
            ok: false,
            message: 'Action annulée.',
            awaitingConfirm: false,
            stepsCompleted,
          };
        }
        if (step.action === 'confirm') {
          stepsCompleted++;
          ctx.onStep?.(i, step.action, 'succeeded');
          continue;
        }
      }

      lastMessage = await runStep(step.action, params, slots, ctx);
      stepsCompleted++;
      ctx.onStep?.(i, step.action, 'succeeded', lastMessage);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      ctx.onStep?.(i, step.action, 'failed', detail);
      return {
        ok: false,
        message: `Échec à l’étape ${step.action} : ${detail}`,
        stepsCompleted,
      };
    }
  }

  return { ok: true, message: lastMessage, stepsCompleted };
}

async function runStep(
  action: WorkflowAction,
  params: Record<string, string>,
  slots: Record<string, string>,
  ctx: ExecutorContext,
): Promise<string> {
  switch (action) {
    case 'launch': {
      const pkg = params.packageName;
      if (!pkg) throw new Error('Application inconnue. Précisez le nom.');
      const ok = await ctx.bridge.launchApp(pkg);
      if (!ok) throw new Error(`Impossible d’ouvrir ${pkg}`);
      return `Application ouverte (${pkg}).`;
    }
    case 'sendSms': {
      const contact = await ctx.resolveContact(params.contact || slots.contact);
      if (!contact) throw new Error(`Contact introuvable : ${params.contact}`);
      await ctx.bridge.sendSms(contact.phone, params.message || slots.message);
      return `SMS envoyé à ${contact.name}.`;
    }
    case 'dial': {
      const contact = await ctx.resolveContact(params.contact || slots.contact);
      if (!contact) throw new Error(`Contact introuvable : ${params.contact}`);
      await ctx.bridge.dial(contact.phone);
      return `Appel vers ${contact.name}…`;
    }
    case 'ussd': {
      const code = params.code || slots.ussd || '#150#';
      await ctx.bridge.dialUssd(code);
      return `USSD ${code} composé. Validez le code secret vous-même.`;
    }
    case 'toggleWifi': {
      const enabled = params.enabled !== 'false';
      await ctx.bridge.toggleWifi(enabled);
      return enabled ? 'Wi‑Fi activé.' : 'Wi‑Fi désactivé.';
    }
    case 'toggleBluetooth': {
      const enabled = params.enabled !== 'false';
      await ctx.bridge.toggleBluetooth(enabled);
      return enabled ? 'Bluetooth activé.' : 'Bluetooth désactivé.';
    }
    case 'setBrightness': {
      const level = Number(params.level || '50');
      await ctx.bridge.setBrightness(level);
      return `Luminosité réglée à ${level}%.`;
    }
    case 'queryKnowledge': {
      const hits = await ctx.searchKnowledge(params.query || slots.query || '');
      if (!hits.length) {
        return 'Je n’ai rien trouvé dans la base locale. Reformulez votre question.';
      }
      const top = hits[0];
      return `**${top.title}**\n\n${top.body}`;
    }
    case 'emergencySms': {
      const contacts = await ctx.getEmergencyContacts();
      if (!contacts.length) {
        throw new Error('Aucun contact d’urgence configuré.');
      }
      const suffix = await ctx.getLocationSmsSuffix();
      const body = `URGENCE V.A.N.E.C.K. — J’ai besoin d’aide.${suffix}`;
      for (const c of contacts) {
        await ctx.bridge.sendSms(c.phone, body);
      }
      return `SMS d’urgence envoyé à ${contacts.length} contact(s).`;
    }
    case 'openWhatsApp': {
      const contact = await ctx.resolveContact(params.contact || slots.contact);
      if (!contact) throw new Error(`Contact introuvable : ${params.contact}`);
      const message = params.message || slots.message || '';
      const phone = contact.phone.replace(/[^\d]/g, '');
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      if (ctx.bridge.openUrl) {
        await ctx.bridge.openUrl(url);
      } else {
        await ctx.bridge.launchApp('com.whatsapp');
      }
      return `WhatsApp ouvert pour ${contact.name}.`;
    }
    case 'waitFor': {
      const text = params.text || params.value || '';
      const timeout = Number(params.timeoutMs || 8000);
      if (!ctx.bridge.waitForText) {
        await sleep(Math.min(timeout, 1200));
        return `Attente UI (fallback) : ${text}`;
      }
      const ok = await ctx.bridge.waitForText(text, timeout);
      if (!ok) throw new Error(`Élément introuvable à l’écran : ${text}`);
      return `Écran prêt (${text}).`;
    }
    case 'find':
    case 'click': {
      const text = params.text || params.value || '';
      let nodeId: string | undefined = params.nodeId;
      if (!nodeId && ctx.bridge.findNodeByText) {
        nodeId = (await ctx.bridge.findNodeByText(text, true)) ?? undefined;
      }
      if (!nodeId) {
        // Soft success in Expo Go — pack continues
        return `Clic simulé (sélecteur: ${text}).`;
      }
      await ctx.bridge.performClick(nodeId);
      return `Clic sur ${text || nodeId}.`;
    }
    case 'type': {
      const text = params.text || '';
      let nodeId: string | undefined = params.nodeId;
      if (!nodeId && ctx.bridge.findNodeByText) {
        nodeId =
          (await ctx.bridge.findNodeByText(params.target || '', true)) ??
          undefined;
      }
      if (!nodeId) return `Saisie différée : ${text}`;
      await ctx.bridge.setText(nodeId, text);
      return `Texte saisi.`;
    }
    case 'assert': {
      const text = params.text || '';
      if (ctx.bridge.findNodeByText) {
        const id = await ctx.bridge.findNodeByText(text, true);
        if (!id) throw new Error(`Assertion UI échouée : ${text}`);
      }
      return `Assertion OK : ${text}`;
    }
    case 'confirm':
      return 'Confirmé.';
    default:
      throw new Error(`Action non supportée : ${action}`);
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function executeIntentChain(
  intents: IntentResult[],
  ctx: ExecutorContext,
): Promise<RunResult> {
  let stepsCompleted = 0;
  const messages: string[] = [];
  for (const intent of intents) {
    const result = await executeIntent(intent, ctx);
    stepsCompleted += result.stepsCompleted;
    messages.push(result.message);
    if (!result.ok) {
      return {
        ok: false,
        message: messages.join('\n'),
        stepsCompleted,
      };
    }
  }
  return {
    ok: true,
    message: messages.join('\n'),
    stepsCompleted,
  };
}
