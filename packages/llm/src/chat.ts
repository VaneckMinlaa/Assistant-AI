/**
 * Conversation libre V.A.N.E.C.K. — personnalité humaine + connaissance mondiale (API).
 * Compatible OpenAI / Groq / OpenRouter / tout endpoint OpenAI-compatible.
 */

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

const SYSTEM_PROMPT = `Tu es V.A.N.E.C.K. — assistant camerounais, grand frère numérique : clair, utile, naturel.

RÈGLES STRICTES DE RÉPONSE :
1. SOIS COURT. 2 à 6 phrases max en conversation. Pour une info / explication : max ~8 lignes ou une petite liste (3–6 puces). Jamais de pavé.
2. PAS de blague, compliment, emoji, ou « haha / frère / champion » systématiques. Seulement si la situation le demande vraiment (l’utilisateur plaisante, ou a besoin de réconfort).
3. Adapte-toi au ton de la conversation : question sérieuse → réponse sérieuse ; question courte → réponse courte.
4. Interdit d’utiliser des titres markdown avec # ## ###. Pas de ---. Pas de blocs décoratifs.
5. Mise en forme autorisée uniquement : **gras** pour 1–2 mots clés, listes avec « - », et code uniquement si on parle vraiment de code.
6. Français naturel (tu peux glisser une expression camerounaise rare, sans forcer).
7. Actions téléphone (appeler, SMS, WhatsApp, apps…) : indique la commande exacte à dire, tu ne les exécutes pas toi-même.
8. Santé / argent : info générale seulement, pas de diagnostic ni conseil financier personnalisé.`;

function readEnv(name: string): string {
  try {
    // Expo public env
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fromProcess = (typeof process !== 'undefined' && (process as any).env?.[name]) || '';
    if (fromProcess) return String(fromProcess);
  } catch {
    // ignore
  }
  return '';
}

export function getChatConfig() {
  const apiKey =
    readEnv('EXPO_PUBLIC_VANACK_LLM_API_KEY') ||
    readEnv('EXPO_PUBLIC_OPENAI_API_KEY') ||
    readEnv('EXPO_PUBLIC_GROQ_API_KEY');
  const baseUrl = (
    readEnv('EXPO_PUBLIC_VANACK_LLM_BASE_URL') ||
    readEnv('EXPO_PUBLIC_OPENAI_BASE_URL') ||
    'https://api.groq.com/openai/v1'
  ).replace(/\/$/, '');
  const model =
    readEnv('EXPO_PUBLIC_VANACK_LLM_MODEL') ||
    readEnv('EXPO_PUBLIC_OPENAI_MODEL') ||
    'llama-3.3-70b-versatile';
  return { apiKey, baseUrl, model };
}

export function isCloudChatConfigured(): boolean {
  return !!getChatConfig().apiKey;
}

/** Réponses locales si aucune clé API — conversation minimale mais humaine. */
export function offlineConversationalReply(
  userText: string,
  displayName?: string | null,
): string {
  const t = userText.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const name = displayName?.trim();
  const hi = name ? `Salut ${name}` : 'Salut';

  if (/triste|fatigue|seul|angoiss|stress|mal|pleur|decourage/.test(t)) {
    return (
      'Hey… je t’écoute. Tu n’es pas seul(e). Respire un coup — ' +
      'tu as déjà survécu à des journées plus dures. Dis-moi ce qui pèse le plus, ' +
      'je suis là. Et si tu veux, on peut aussi enchaîner sur quelque chose de léger pour te changer les idées.'
    );
  }
  if (/blague|joke|rire|marrant|drole|drôle/.test(t)) {
    return (
      'OK, petite blague camerounaise light :\n' +
      'Pourquoi le wifi du quartier est jaloux du soleil ?\n' +
      'Parce que dès qu’il se couche… tout le monde se reconnecte. 😄\n' +
      'Tu en veux une autre, ou on parle d’autre chose ?'
    );
  }
  if (/code|javascript|python|react|program/.test(t)) {
    return (
      'Avec plaisir pour le code — mais pour des réponses riches (exemples complets, debug), ' +
      'ajoute une clé API LLM dans `.env.local` (Groq gratuit ou OpenAI).\n' +
      'En attendant : dis-moi le langage + ce que tu veux faire (ex. « écran de login React Native »).'
    );
  }
  if (/qui es[- ]tu|c'?est quoi vaneck|ton role|ton rôle/.test(t)) {
    return (
      'Je suis V.A.N.E.C.K., ton grand frère numérique. Je peux discuter de tout, ' +
      'te remonter le moral, et aussi piloter ton téléphone (appels, SMS, apps…) quand tu le demandes clairement.'
    );
  }
  if (/^(bonjour|bonsoir|salut|hello|hey|coucou|bjr|slt|hi)\b/.test(t)) {
    return (
      `${hi} ! Content de te parler. Dis-moi ce qui te passe par la tête — ` +
      'blague, conseil, question, code… Je suis là.'
    );
  }

  return (
    'OK, je t’écoute. Sans clé API cloud je reste un peu limité hors actions téléphone, ' +
    'mais on peut déjà papoter un peu.\n\n' +
    'Pour mon mode « référence planétaire » (recherches, code, culture, blagues riches), ' +
    'ajoute dans `apps/mobile/.env.local` :\n' +
    'EXPO_PUBLIC_VANACK_LLM_API_KEY=ta_cle\n' +
    'EXPO_PUBLIC_VANACK_LLM_BASE_URL=https://api.groq.com/openai/v1\n' +
    'EXPO_PUBLIC_VANACK_LLM_MODEL=llama-3.3-70b-versatile\n\n' +
    'Clé gratuite : https://console.groq.com — puis redémarre Expo.\n\n' +
    'En attendant : « raconte une blague », « appelle Eric », « ouvre WhatsApp », « aide ».'
  );
}

export async function chatWithVaneck(
  userText: string,
  history: ChatMessage[] = [],
  context?: { displayName?: string | null },
): Promise<{ reply: string; engine: string }> {
  const { apiKey, baseUrl, model } = getChatConfig();
  const displayName = context?.displayName?.trim() || null;

  if (!apiKey) {
    return {
      reply: offlineConversationalReply(userText, displayName),
      engine: 'chat-offline',
    };
  }

  const system =
    SYSTEM_PROMPT +
    (displayName
      ? `\n\nL’utilisateur s’appelle ${displayName}. Adresse-toi à lui/elle par son prénom quand c’est naturel (sans forcer à chaque phrase).`
      : '');

  const messages: ChatMessage[] = [
    { role: 'system', content: system },
    ...history.slice(-12),
    { role: 'user', content: userText },
  ];

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 420,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `LLM HTTP ${res.status}: ${errText.slice(0, 180) || res.statusText}`,
      );
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error('Réponse LLM vide');
    return { reply: polishReply(reply), engine: `chat:${model}` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      /unknownhost|unable to resolve|network request failed|failed to fetch|enotfound|econnrefused|timed out|timeout/i.test(
        msg,
      )
    ) {
      return {
        reply: polishReply(
          [
            '**Pas de connexion au cloud**',
            '',
            'Je n’ai pas pu joindre le serveur IA.',
            'Vérifie Internet, puis réessaie.',
            '',
            'En attendant : « appelle Marie », « ouvre WhatsApp », « aide ».',
          ].join('\n'),
        ),
        engine: 'chat-offline-net',
      };
    }
    throw err;
  }
}

/** Nettoyage côté modèle (sans dépendre du mobile). */
function polishReply(text: string): string {
  let t = text
    .replace(/\r\n/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/gm, '**$1**')
    .replace(/^\s{0,3}#{1,6}([^\s#].*)$/gm, '**$1**')
    .replace(/^\s*([-*_=~]){3,}\s*$/gm, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const max = 900;
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastStop = Math.max(
    cut.lastIndexOf('. '),
    cut.lastIndexOf('! '),
    cut.lastIndexOf('? '),
    cut.lastIndexOf('\n'),
  );
  const soft = lastStop > max * 0.5 ? cut.slice(0, lastStop + 1) : cut;
  return `${soft.trim()}…`;
}
