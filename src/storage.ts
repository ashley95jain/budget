import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  BudgetMonth,
  BudgetWidgetSnapshot,
  createDefaultBudget,
  getCurrentMonthId,
  toWidgetSnapshot,
} from './budget';
import { saveWidgetSnapshot } from 'shared-budget-storage';

const latestMonthKey = 'budget.latestMonthId';

function monthStorageKey(monthId: string) {
  return `budget.month.${monthId}`;
}

export async function loadBudgetMonth() {
  const currentMonthId = getCurrentMonthId();
  const latestMonthId = await AsyncStorage.getItem(latestMonthKey);
  const monthId = latestMonthId === currentMonthId ? latestMonthId : currentMonthId;
  const stored = await AsyncStorage.getItem(monthStorageKey(monthId));

  if (!stored) {
    return createDefaultBudget(monthId);
  }

  try {
    const parsed = JSON.parse(stored) as BudgetMonth;

    if (parsed.monthId !== currentMonthId) {
      return createDefaultBudget(currentMonthId);
    }

    return parsed;
  } catch {
    return createDefaultBudget(currentMonthId);
  }
}

export async function saveBudgetMonth(month: BudgetMonth) {
  await AsyncStorage.setItem(latestMonthKey, month.monthId);
  await AsyncStorage.setItem(monthStorageKey(month.monthId), JSON.stringify(month));

  await publishWidgetSnapshot(toWidgetSnapshot(month));
}

async function publishWidgetSnapshot(snapshot: BudgetWidgetSnapshot) {
  try {
    await saveWidgetSnapshot(JSON.stringify(snapshot));
  } catch {
    // Custom native modules are unavailable in Expo Go and on non-iOS platforms.
  }
}
