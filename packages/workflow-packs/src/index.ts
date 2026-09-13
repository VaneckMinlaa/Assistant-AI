export type Selector =
  | { by: 'text'; value: string; partial?: boolean }
  | { by: 'viewId'; value: string }
  | { by: 'contentDescription'; value: string; partial?: boolean };

export type PackStep =
  | { action: 'launch'; packageName: string }
  | { action: 'waitFor'; selector: Selector; timeoutMs?: number }
  | { action: 'click'; selector: Selector }
  | { action: 'type'; selector: Selector; text: string }
  | { action: 'openUrl'; url: string }
  | { action: 'ussd'; code: string }
  | { action: 'confirm'; summary: string; critical?: boolean }
  | { action: 'sleep'; ms: number };

export type WorkflowPack = {
  id: string;
  app: 'whatsapp' | 'orange_money' | 'facebook';
  packageName: string;
  minAppVersion?: string;
  version: number;
  description: string;
  steps: PackStep[];
};

export const WHATSAPP_SEND_MESSAGE: WorkflowPack = {
  id: 'wa-send-message',
  app: 'whatsapp',
  packageName: 'com.whatsapp',
  version: 2,
  description: 'Ouvre WhatsApp via wa.me puis confirme l’écran conversation',
  steps: [
    {
      action: 'openUrl',
      url: 'https://wa.me/{{phoneDigits}}?text={{messageEncoded}}',
    },
    {
      action: 'waitFor',
      selector: { by: 'text', value: 'WhatsApp', partial: true },
      timeoutMs: 8000,
    },
  ],
};

export const ORANGE_MONEY_TRANSFER: WorkflowPack = {
  id: 'om-transfer-ussd',
  app: 'orange_money',
  packageName: 'com.orange.money',
  version: 2,
  description: 'Transfert OM via USSD #150# avec confirmation critique',
  steps: [
    {
      action: 'confirm',
      critical: true,
      summary:
        'Transfert Orange Money {{amount}} FCFA vers {{beneficiary}}. Confirmez ?',
    },
    { action: 'ussd', code: '{{ussd}}' },
    { action: 'sleep', ms: 500 },
    {
      action: 'launch',
      packageName: 'com.orange.money',
    },
  ],
};

export const FACEBOOK_STATUS: WorkflowPack = {
  id: 'fb-open-composer',
  app: 'facebook',
  packageName: 'com.facebook.katana',
  version: 1,
  description: 'Ouvre Facebook et cherche le compositeur de statut',
  steps: [
    { action: 'launch', packageName: 'com.facebook.katana' },
    {
      action: 'waitFor',
      selector: { by: 'text', value: 'Facebook', partial: true },
      timeoutMs: 10000,
    },
    {
      action: 'click',
      selector: { by: 'text', value: "What's on your mind", partial: true },
    },
  ],
};

/** Compound pack: OM transfer then WhatsApp notify (Phase 2 multi-app). */
export const OM_THEN_WHATSAPP: WorkflowPack = {
  id: 'om-then-whatsapp',
  app: 'orange_money',
  packageName: 'com.orange.money',
  version: 1,
  description: 'Enchaîne Mobile Money puis message WhatsApp',
  steps: [
    {
      action: 'confirm',
      critical: true,
      summary:
        'Envoyer {{amount}} FCFA à {{beneficiary}} puis message WhatsApp ?',
    },
    { action: 'ussd', code: '{{ussd}}' },
    { action: 'sleep', ms: 800 },
    {
      action: 'openUrl',
      url: 'https://wa.me/{{phoneDigits}}?text={{messageEncoded}}',
    },
  ],
};

export const PACKS: WorkflowPack[] = [
  WHATSAPP_SEND_MESSAGE,
  ORANGE_MONEY_TRANSFER,
  FACEBOOK_STATUS,
  OM_THEN_WHATSAPP,
];

export function getPack(id: string): WorkflowPack | undefined {
  return PACKS.find((p) => p.id === id);
}

export function interpolatePack(
  template: string,
  slots: Record<string, string>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => slots[key] ?? '');
}
