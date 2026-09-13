import * as Contacts from 'expo-contacts/legacy';
import { Platform } from 'react-native';
import { resolveContactLocal } from './localStore';

export type ResolvedContact = { name: string; phone: string };

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9+\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function digitsOnly(s: string): string {
  return s.replace(/[^\d+]/g, '');
}

function scoreNameMatch(query: string, candidate: string): number {
  const q = normalizeName(query);
  const c = normalizeName(candidate);
  if (!q || !c) return 0;
  if (c === q) return 100;
  if (c.startsWith(q) || q.startsWith(c)) return 90;
  if (c.includes(q) || q.includes(c)) return 75;
  const qTokens = q.split(' ').filter((t) => t.length > 1);
  const cTokens = c.split(' ');
  let hits = 0;
  for (const t of qTokens) {
    if (cTokens.some((ct) => ct.includes(t) || t.includes(ct))) hits += 1;
  }
  if (!qTokens.length) return 0;
  return Math.round((hits / qTokens.length) * 70);
}

async function ensureContactsPermission(): Promise<boolean> {
  const current = await Contacts.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Contacts.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Résout un contact par nom OU numéro, via le carnet du téléphone.
 * Fallback : carnet local (Paul, Maman…) puis numéro brut.
 */
export async function resolveDeviceContact(
  query: string,
): Promise<ResolvedContact | null> {
  const raw = query.trim();
  if (!raw) return null;

  const asPhone = digitsOnly(raw);
  if (/^\+?\d{6,}$/.test(asPhone) && asPhone.replace(/\D/g, '').length >= 6) {
    return { name: raw, phone: asPhone };
  }

  const local = resolveContactLocal(raw);

  try {
    const ok = await ensureContactsPermission();
    if (!ok) return local;

    const { data } = await Contacts.getContactsAsync({
      fields: [
        Contacts.Fields.Name,
        Contacts.Fields.FirstName,
        Contacts.Fields.LastName,
        Contacts.Fields.PhoneNumbers,
      ],
      pageSize: 2000,
      sort: Contacts.SortTypes.FirstName,
    });

    type Hit = ResolvedContact & { score: number };
    const hits: Hit[] = [];

    for (const person of data) {
      const display =
        person.name ||
        [person.firstName, person.lastName].filter(Boolean).join(' ') ||
        '';
      const phones = (person.phoneNumbers ?? [])
        .map((p) => p.number)
        .filter(
          (n): n is string =>
            !!n && digitsOnly(n).replace(/\D/g, '').length >= 6,
        );

      if (!display || !phones.length) continue;

      const score = scoreNameMatch(raw, display);
      if (score < 50) continue;

      hits.push({
        name: display,
        phone: digitsOnly(phones[0]),
        score,
      });
    }

    hits.sort((a, b) => b.score - a.score);
    if (hits[0]) {
      return { name: hits[0].name, phone: hits[0].phone };
    }

    const soft: Hit[] = [];
    const q = normalizeName(raw);
    for (const person of data) {
      const display =
        person.name ||
        [person.firstName, person.lastName].filter(Boolean).join(' ') ||
        '';
      const phones = (person.phoneNumbers ?? [])
        .map((p) => p.number)
        .filter(
          (n): n is string =>
            !!n && digitsOnly(n).replace(/\D/g, '').length >= 6,
        );
      if (!display || !phones.length) continue;
      const n = normalizeName(display);
      if (
        n.includes(q) ||
        q.split(' ').some((t) => t.length > 2 && n.includes(t))
      ) {
        soft.push({ name: display, phone: digitsOnly(phones[0]), score: 40 });
      }
    }
    soft.sort((a, b) => b.score - a.score);
    if (soft[0]) return { name: soft[0].name, phone: soft[0].phone };

    return local;
  } catch {
    return local;
  }
}

export function isContactsSupported(): boolean {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}
