import { KNOWLEDGE_SEED, type KnowledgeSeed } from '@vaneck/db';

export type LocalMessage = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  meta?: string;
};

const memoryArticles: KnowledgeSeed[] = [...KNOWLEDGE_SEED];

let emergencyContacts = [
  { name: 'Contact urgence 1', phone: '+237600000001' },
  { name: 'Contact urgence 2', phone: '+237600000002' },
];

const contactDirectory: Record<string, string> = {
  paul: '+237670000001',
  maman: '+237670000002',
  papa: '+237670000003',
  frere: '+237670000004',
  frère: '+237670000004',
};

export function searchKnowledgeLocal(query: string) {
  const q = query.toLowerCase();
  return memoryArticles
    .map((a) => {
      const hay = `${a.title} ${a.body} ${a.category}`.toLowerCase();
      let score = 0;
      for (const token of q.split(/\s+/)) {
        if (token.length > 2 && hay.includes(token)) score += 1;
      }
      return { title: a.title, body: a.body, score };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function resolveContactLocal(name: string) {
  const key = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim();
  for (const [n, phone] of Object.entries(contactDirectory)) {
    if (key.includes(n) || n.includes(key)) {
      return { name: n, phone };
    }
  }
  // Accept raw phone numbers
  if (/^\+?\d[\d\s-]{6,}$/.test(name.trim())) {
    return { name, phone: name.replace(/\s/g, '') };
  }
  return null;
}

export function getEmergencyContactsLocal() {
  return emergencyContacts;
}

export function setEmergencyContactsLocal(
  contacts: Array<{ name: string; phone: string }>,
) {
  emergencyContacts = contacts.slice(0, 3);
}

export function getArticles() {
  return memoryArticles;
}

export function uuid() {
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
