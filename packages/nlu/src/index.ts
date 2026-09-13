export type IntentName =
  | 'open_app'
  | 'send_sms'
  | 'call_contact'
  | 'send_whatsapp_message'
  | 'ussd_mobile_money'
  | 'toggle_wifi'
  | 'toggle_bluetooth'
  | 'set_brightness'
  | 'query_knowledge'
  | 'emergency_sms'
  | 'unknown'
  | 'help';

export type IntentResult = {
  intent: IntentName;
  slots: Record<string, string>;
  confidence: number;
  critical: boolean;
  rawText: string;
};

type Rule = {
  intent: IntentName;
  critical: boolean;
  patterns: RegExp[];
  extract?: (text: string, match: RegExpMatchArray) => Record<string, string>;
};

const APP_ALIASES: Record<string, string> = {
  whatsapp: 'com.whatsapp',
  facebook: 'com.facebook.katana',
  chrome: 'com.android.chrome',
  'orange money': 'com.orange.money',
  'orange-money': 'com.orange.money',
  mtn: 'com.mtn.momo',
  parametres: 'com.android.settings',
  settings: 'com.android.settings',
  youtube: 'com.google.android.youtube',
  maps: 'com.google.android.apps.maps',
  gmail: 'com.google.android.gm',
  telephone: 'com.android.dialer',
  phone: 'com.android.dialer',
};

/** Deep links / schemes for Expo Go (sans module natif). */
export const APP_URLS: Record<string, string> = {
  'com.whatsapp': 'whatsapp://send',
  'com.facebook.katana': 'fb://',
  'com.android.chrome': 'https://www.google.com',
  'com.google.android.youtube': 'vnd.youtube://',
  'com.google.android.apps.maps': 'geo:0,0?q=',
  'com.google.android.gm': 'googlegmail://',
  'com.android.settings': 'app-settings:',
  'com.android.dialer': 'tel:',
  'com.orange.money': 'orangemoney://',
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const RULES: Rule[] = [
  {
    intent: 'emergency_sms',
    critical: true,
    patterns: [
      /\b(urgence|sos|je suis en danger|aide[- ]moi|emergency)\b/i,
    ],
  },
  {
    intent: 'ussd_mobile_money',
    critical: true,
    patterns: [
      /(?:envoie|envoyer|transfert|transferer)\s+(\d[\d\s]*)\s*(?:fcfa|f\s*cfa)?\s*(?:a|au)?\s*(.+)/i,
      /orange money|mobile money|ussd|#150#/i,
    ],
    extract: (_text, match): Record<string, string> => {
      if (match[1] && match[2]) {
        return {
          amount: match[1].replace(/\s/g, ''),
          beneficiary: match[2].trim(),
          ussd: '#150#',
        };
      }
      return { ussd: '#150#' };
    },
  },
  {
    intent: 'send_whatsapp_message',
    critical: false,
    patterns: [
      /(?:whatsapp|whats\s*app).*(?:dis|envoie|envoyer|message)\s+(?:a|à)?\s*(.+?)\s*(?:que|:)\s*(.+)/i,
      /(?:dis|envoie|envoyer)\s+(?:a|à)\s*(.+?)\s+sur whatsapp\s*(.+)/i,
      /(?:envoie|envoyer)\s+(?:un\s+)?whatsapp\s+(?:a|à)\s*(.+?)\s*(?:que|:)\s*(.+)/i,
      /(?:envoie|envoyer)\s+(?:un\s+)?whats\s*app\s+(?:a|à)\s*(.+?)\s*(?:que|:)\s*(.+)/i,
    ],
    extract: (_text, match) => ({
      contact: match[1]?.trim() ?? '',
      message: match[2]?.trim() ?? '',
    }),
  },
  {
    intent: 'send_sms',
    critical: false,
    patterns: [
      /(?:sms|texto).*(?:a)\s*(.+?)\s*(?:que|:)\s*(.+)/i,
      /envoie(?:r)?\s+(?:un\s+)?sms\s+(?:a)\s*(.+?)\s*(?:que|:)\s*(.+)/i,
    ],
    extract: (_text, match) => ({
      contact: match[1]?.trim() ?? '',
      message: match[2]?.trim() ?? '',
    }),
  },
  {
    intent: 'call_contact',
    critical: false,
    patterns: [
      /(?:appelle|appeler|appel|call)\s+(.+)/i,
      /(?:passe|passer)\s+(?:un\s+)?coup de fil\s+(?:a|à)\s+(.+)/i,
      /(?:telephoner|téléphoner)\s+(?:a|à)\s+(.+)/i,
    ],
    extract: (_text, match) => ({ contact: match[1]?.trim() ?? '' }),
  },
  {
    intent: 'toggle_wifi',
    critical: false,
    patterns: [
      /(?:desactive|desactiver|coupe|couper|disable)\s+(?:le\s+)?wifi/i,
      /(?:^|\s)(?:active|activer|allume|allumer|enable)\s+(?:le\s+)?wifi/i,
    ],
    extract: (text) => ({
      enabled: /desactiv|coupe|disable/i.test(text) ? 'false' : 'true',
    }),
  },
  {
    intent: 'toggle_bluetooth',
    critical: false,
    patterns: [
      /(?:desactive|desactiver|coupe|couper)\s+(?:le\s+)?bluetooth/i,
      /(?:^|\s)(?:active|activer|allume|allumer)\s+(?:le\s+)?bluetooth/i,
    ],
    extract: (text) => ({
      enabled: /desactiv|coupe/i.test(text) ? 'false' : 'true',
    }),
  },
  {
    intent: 'set_brightness',
    critical: false,
    patterns: [
      /(?:luminosite|brightness).*(?:a|=)\s*(\d{1,3})/i,
      /(?:augmente|diminue)\s+(?:la\s+)?luminosite/i,
    ],
    extract: (text, match) => {
      if (match[1]) return { level: match[1] };
      return { level: /augmente/i.test(text) ? '80' : '30' };
    },
  },
  {
    intent: 'open_app',
    critical: false,
    patterns: [/(?:ouvre|ouvrir|lance|lancer|open)\s+(.+)/i],
    extract: (_text, match) => {
      const name = normalize(match[1] ?? '');
      const pkg =
        Object.entries(APP_ALIASES).find(([alias]) => name.includes(alias))?.[1] ??
        '';
      return { app: match[1]?.trim() ?? '', packageName: pkg };
    },
  },
  {
    intent: 'query_knowledge',
    critical: false,
    // Base locale = sujets camerounais précis seulement.
    // Le reste (recherche, code, culture mondiale) → conversation LLM.
    patterns: [
      /\b(marche|ndole|ndolé|cni|eneo|paludisme|recette|procedure|procédure|yaounde|yaoundé|douala|bafoussam|bamenda)\b/i,
      /(?:c'?est quoi|explique|comment)\s+(?:le\s+|la\s+|l[''])?(?:marche|ndole|ndolé|cni|eneo|paludisme)/i,
    ],
    extract: (text) => ({ query: text }),
  },
  {
    intent: 'help',
    critical: false,
    patterns: [
      /^(?:\?+|aide|help)$/i,
      /\b(aide|help|que peux[- ]tu faire|commandes)\b/i,
    ],
  },
];

export function parseIntent(rawText: string): IntentResult {
  const text = normalize(rawText);
  if (!text) {
    return {
      intent: 'unknown',
      slots: {},
      confidence: 0,
      critical: false,
      rawText: rawText.trim(),
    };
  }

  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      const match = text.match(pattern);
      if (match) {
        const slots = rule.extract ? rule.extract(text, match) : {};
        return {
          intent: rule.intent,
          slots,
          confidence: 85,
          critical: rule.critical,
          rawText: rawText.trim(),
        };
      }
    }
  }

  return {
    intent: 'unknown',
    slots: {},
    confidence: 30,
    critical: false,
    rawText: rawText.trim(),
  };
}

export function isGreeting(rawText: string): boolean {
  const text = normalize(rawText);
  return /^(bonjour|bonsoir|salut|hello|hey|coucou|bjr|slt|hi)([\s!?.]|$)/i.test(
    text,
  );
}

export function greetingReply(): string {
  return [
    'Salut ! Je suis V.A.N.E.C.K. — ton grand frère numérique.',
    'On peut discuter de tout : blagues, réconfort, code, recherches…',
    'Et aussi piloter ton téléphone : appels, SMS, WhatsApp, apps.',
    'Exemples : « raconte une blague », « appelle Eric », « ouvre WhatsApp ».',
    'Dis « aide » pour la liste complète.',
  ].join('\n');
}

export function helpText(): string {
  return [
    'Je peux dialoguer comme un humain — blagues, écoute, conseils, explications, code, culture mondiale.',
    'Et sur ton téléphone :',
    '• Ouvrir une app (« ouvre WhatsApp »)',
    '• Appeler (« appelle Marie », « Appel Eric », « appelle +2376… »)',
    '• SMS / WhatsApp à un contact',
    '• Orange Money / USSD (avec confirmation)',
    '• Wi‑Fi / Bluetooth',
    '• Urgence SOS',
    'Pose-moi n’importe quelle question — je réponds en conversation, pas seulement en commandes.',
  ].join('\n');
}

export { APP_ALIASES, normalize };
