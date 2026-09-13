import { VaneckA11y } from '@vaneck/native-a11y';
import type { DeviceBridge, ExecutorContext } from '@vaneck/task-engine';
import {
  getEmergencyContactsLocal,
  searchKnowledgeLocal,
} from './localStore';
import { resolveDeviceContact } from './contactsService';

export function createDeviceBridge(): DeviceBridge {
  return {
    isAccessibilityEnabled: () => VaneckA11y.isAccessibilityEnabled(),
    openAccessibilitySettings: () => VaneckA11y.openAccessibilitySettings(),
    launchApp: (pkg) => VaneckA11y.launchApp(pkg),
    openUrl: (url) => VaneckA11y.openUrl(url),
    sendSms: (phone, message) => VaneckA11y.sendSms(phone, message),
    dial: (phone) => VaneckA11y.dial(phone),
    dialUssd: (code) => VaneckA11y.dialUssd(code),
    toggleWifi: (enabled) => VaneckA11y.toggleWifi(enabled),
    toggleBluetooth: (enabled) => VaneckA11y.toggleBluetooth(enabled),
    setBrightness: (level) => VaneckA11y.setBrightness(level),
    dumpUiTree: () => VaneckA11y.dumpUiTree(),
    performClick: (nodeId) => VaneckA11y.performClick(nodeId),
    setText: (nodeId, text) => VaneckA11y.setText(nodeId, text),
    findNodeByText: (text, partial) => VaneckA11y.findNodeByText(text, partial),
    waitForText: (text, timeoutMs) => VaneckA11y.waitForText(text, timeoutMs),
  };
}

export function createExecutorContext(
  requestConfirmation: (summary: string) => Promise<boolean>,
  onStep?: ExecutorContext['onStep'],
): ExecutorContext {
  return {
    bridge: createDeviceBridge(),
    resolveContact: async (name) => resolveDeviceContact(name),
    searchKnowledge: async (query) => searchKnowledgeLocal(query),
    getEmergencyContacts: async () => getEmergencyContactsLocal(),
    getLocationSmsSuffix: async () => {
      return ' Position: activez la localisation pour GPS précis.';
    },
    requestConfirmation,
    onStep,
  };
}
