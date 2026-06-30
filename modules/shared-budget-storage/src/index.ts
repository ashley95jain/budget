import { Platform } from 'react-native';
import { requireNativeModule } from 'expo-modules-core';

type SharedBudgetStorageModule = {
  saveSnapshot(snapshotJson: string, appGroupIdentifier: string): Promise<boolean>;
};

const appGroupIdentifier = 'group.com.example.couplebudget';

function getNativeModule() {
  if (Platform.OS !== 'ios') {
    return null;
  }

  try {
    return requireNativeModule<SharedBudgetStorageModule>('SharedBudgetStorage');
  } catch {
    return null;
  }
}

export async function saveWidgetSnapshot(snapshotJson: string) {
  const nativeModule = getNativeModule();

  if (!nativeModule) {
    return false;
  }

  return nativeModule.saveSnapshot(snapshotJson, appGroupIdentifier);
}
