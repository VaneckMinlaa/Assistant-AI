import { Linking, PermissionsAndroid, Platform } from 'react-native';

export type AppPermissionId =
  | 'sms'
  | 'phone'
  | 'location'
  | 'contacts'
  | 'microphone'
  | 'accessibility';

export type PermissionStatus = 'granted' | 'denied' | 'unavailable' | 'blocked';

const ANDROID_MAP: Record<
  Exclude<AppPermissionId, 'accessibility'>,
  (typeof PermissionsAndroid.PERMISSIONS)[keyof typeof PermissionsAndroid.PERMISSIONS]
> = {
  sms: PermissionsAndroid.PERMISSIONS.SEND_SMS,
  phone: PermissionsAndroid.PERMISSIONS.CALL_PHONE,
  location: PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  contacts: PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
  microphone: PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
};

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let done = false;
    const t = setTimeout(() => {
      if (!done) {
        done = true;
        resolve(fallback);
      }
    }, ms);
    promise
      .then((v) => {
        if (!done) {
          done = true;
          clearTimeout(t);
          resolve(v);
        }
      })
      .catch(() => {
        if (!done) {
          done = true;
          clearTimeout(t);
          resolve(fallback);
        }
      });
  });
}

export async function checkPermission(
  id: AppPermissionId,
): Promise<PermissionStatus> {
  if (id === 'accessibility') return 'unavailable';
  if (Platform.OS !== 'android') return 'unavailable';

  try {
    const ok = await withTimeout(
      PermissionsAndroid.check(ANDROID_MAP[id]),
      400,
      false,
    );
    return ok ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

/** Affiche le popup système Android pour une permission runtime. */
export async function requestPermission(
  id: AppPermissionId,
): Promise<PermissionStatus> {
  if (id === 'accessibility') {
    try {
      await Linking.openSettings();
    } catch {
      // ignore
    }
    return 'unavailable';
  }
  if (Platform.OS !== 'android') return 'unavailable';

  try {
    const result = await withTimeout(
      PermissionsAndroid.request(ANDROID_MAP[id], {
        title: titleFor(id),
        message: messageFor(id),
        buttonPositive: 'Autoriser',
        buttonNegative: 'Plus tard',
      }),
      8000,
      PermissionsAndroid.RESULTS.DENIED,
    );
    if (result === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
    return 'denied';
  } catch {
    return 'unavailable';
  }
}

/** Enchaîne les popups pour les permissions encore refusées (rapide, timeout court). */
export async function requestAllRuntimePermissions(
  ids: Exclude<AppPermissionId, 'accessibility'>[] = [
    'contacts',
    'microphone',
    'location',
    'phone',
    'sms',
  ],
): Promise<Record<string, PermissionStatus>> {
  const out: Record<string, PermissionStatus> = {};
  for (const id of ids) {
    const current = await checkPermission(id);
    if (current === 'granted') {
      out[id] = 'granted';
      continue;
    }
    out[id] = await requestPermission(id);
  }
  return out;
}

/** Vérifie toutes les permissions en parallèle (écran d’accueil). */
export async function checkAllPermissions(
  ids: AppPermissionId[] = [
    'contacts',
    'phone',
    'sms',
    'location',
    'microphone',
  ],
): Promise<Record<string, PermissionStatus>> {
  const entries = await Promise.all(
    ids.map(async (id) => [id, await checkPermission(id)] as const),
  );
  return Object.fromEntries(entries);
}

function titleFor(id: Exclude<AppPermissionId, 'accessibility'>): string {
  switch (id) {
    case 'sms':
      return 'SMS d’urgence';
    case 'phone':
      return 'Appels & USSD';
    case 'location':
      return 'Position';
    case 'contacts':
      return 'Contacts';
    case 'microphone':
      return 'Micro';
  }
}

function messageFor(id: Exclude<AppPermissionId, 'accessibility'>): string {
  switch (id) {
    case 'sms':
      return 'V.A.N.E.C.K. envoie des SMS uniquement quand vous le demandez (ex. SOS).';
    case 'phone':
      return 'Pour appeler un contact ou lancer un code USSD Mobile Money.';
    case 'location':
      return 'Pour joindre votre position aux messages d’urgence.';
    case 'contacts':
      return 'Pour retrouver un contact par son nom quand vous dictez une commande.';
    case 'microphone':
      return 'Pour comprendre vos commandes vocales, sans les envoyer au cloud.';
  }
}
