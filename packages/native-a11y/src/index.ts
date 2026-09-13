import { NativeModules, Platform, Linking } from 'react-native';

export type UiNode = {
  id: string;
  depth: number;
  text: string;
  contentDescription: string;
  className: string;
  viewId: string;
  clickable: boolean;
  editable: boolean;
  bounds: { left: number; top: number; right: number; bottom: number };
};

type VaneckA11yNative = {
  isAccessibilityEnabled: () => Promise<boolean>;
  openAccessibilitySettings: () => Promise<void>;
  launchApp: (packageName: string) => Promise<boolean>;
  openUrl: (url: string) => Promise<boolean>;
  sendSms: (phone: string, message: string) => Promise<boolean>;
  dial: (phone: string) => Promise<boolean>;
  dialUssd: (code: string) => Promise<boolean>;
  toggleWifi: (enabled: boolean) => Promise<boolean>;
  toggleBluetooth: (enabled: boolean) => Promise<boolean>;
  setBrightness: (level: number) => Promise<boolean>;
  dumpUiTree: () => Promise<UiNode[]>;
  performClick: (nodeId: string) => Promise<boolean>;
  setText: (nodeId: string, text: string) => Promise<boolean>;
  performSwipe: (x1: number, y1: number, x2: number, y2: number) => Promise<boolean>;
  findNodeByText: (text: string, partial: boolean) => Promise<string | null>;
  waitForText: (text: string, timeoutMs: number) => Promise<boolean>;
};

const Native: Partial<VaneckA11yNative> | undefined = NativeModules.VaneckA11y;

const isNative = Platform.OS === 'android' && !!Native;

async function openUrlFallback(url: string): Promise<boolean> {
  try {
    // canOpenURL est souvent false sur Android sans queries — on tente quand même.
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

const PKG_URLS: Record<string, string[]> = {
  'com.whatsapp': ['whatsapp://send', 'https://wa.me/'],
  'com.facebook.katana': ['fb://', 'https://www.facebook.com'],
  'com.android.chrome': ['https://www.google.com'],
  'com.google.android.youtube': ['vnd.youtube://', 'https://www.youtube.com'],
  'com.google.android.apps.maps': ['geo:0,0', 'https://maps.google.com'],
  'com.google.android.gm': ['googlegmail://', 'mailto:'],
  'com.android.dialer': ['tel:'],
  'com.orange.money': ['orangemoney://', 'https://'],
};

/** Device bridge used by task-engine. Falls back to Linking when native module is absent (Expo Go). */
export const VaneckA11y: VaneckA11yNative = {
  isAccessibilityEnabled: async () => {
    if (!isNative || !Native?.isAccessibilityEnabled) return false;
    return Native.isAccessibilityEnabled();
  },
  openAccessibilitySettings: async () => {
    if (!isNative || !Native?.openAccessibilitySettings) {
      await Linking.openSettings();
      return;
    }
    await Native.openAccessibilitySettings();
  },
  launchApp: async (packageName) => {
    if (isNative && Native?.launchApp) {
      return Native.launchApp(packageName);
    }
    if (packageName === 'com.android.settings') {
      await Linking.openSettings();
      return true;
    }
    const urls = PKG_URLS[packageName] ?? [];
    for (const url of urls) {
      if (await openUrlFallback(url)) return true;
    }
    // Dernier recours : fiche Play Store
    return openUrlFallback(`market://details?id=${packageName}`);
  },
  openUrl: async (url) => {
    if (!isNative || !Native?.openUrl) return openUrlFallback(url);
    return Native.openUrl(url);
  },
  sendSms: async (phone, message) => {
    if (!isNative || !Native?.sendSms) {
      return openUrlFallback(`sms:${phone}?body=${encodeURIComponent(message)}`);
    }
    return Native.sendSms(phone, message);
  },
  dial: async (phone) => {
    if (!isNative || !Native?.dial) return openUrlFallback(`tel:${phone}`);
    return Native.dial(phone);
  },
  dialUssd: async (code) => {
    if (!isNative || !Native?.dialUssd) {
      return openUrlFallback(`tel:${encodeURIComponent(code)}`);
    }
    return Native.dialUssd(code);
  },
  toggleWifi: async (enabled) => {
    if (!isNative || !Native?.toggleWifi) {
      await Linking.openSettings();
      return true;
    }
    return Native.toggleWifi(enabled);
  },
  toggleBluetooth: async (enabled) => {
    if (!isNative || !Native?.toggleBluetooth) {
      await Linking.openSettings();
      return true;
    }
    return Native.toggleBluetooth(enabled);
  },
  setBrightness: async (level) => {
    if (!isNative || !Native?.setBrightness) {
      await Linking.openSettings();
      return true;
    }
    return Native.setBrightness(level);
  },
  dumpUiTree: async () => {
    if (!isNative || !Native?.dumpUiTree) return [];
    return Native.dumpUiTree();
  },
  performClick: async (nodeId) => {
    if (!isNative || !Native?.performClick) return false;
    return Native.performClick(nodeId);
  },
  setText: async (nodeId, text) => {
    if (!isNative || !Native?.setText) return false;
    return Native.setText(nodeId, text);
  },
  performSwipe: async (x1, y1, x2, y2) => {
    if (!isNative || !Native?.performSwipe) return false;
    return Native.performSwipe(x1, y1, x2, y2);
  },
  findNodeByText: async (text, partial) => {
    if (!isNative || !Native?.findNodeByText) return null;
    return Native.findNodeByText(text, partial);
  },
  waitForText: async (text, timeoutMs) => {
    if (!isNative || !Native?.waitForText) return false;
    return Native.waitForText(text, timeoutMs);
  },
};

export function isNativeA11yAvailable(): boolean {
  return isNative;
}

export default VaneckA11y;
