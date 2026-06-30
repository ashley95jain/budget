export type PartnerId = 'alex' | 'jordan';

export type CategoryId =
  | 'groceries'
  | 'dining'
  | 'home'
  | 'transport'
  | 'utilities'
  | 'health'
  | 'fun'
  | 'other';

export type Expense = {
  id: string;
  title: string;
  amountCents: number;
  category: CategoryId;
  paidBy: PartnerId;
  createdAt: string;
};

export type BudgetMonth = {
  monthId: string;
  monthlyBudgetCents: number;
  expenses: Expense[];
};

export type WidgetPartnerTotal = {
  id: PartnerId;
  name: string;
  totalCents: number;
};

export type BudgetWidgetSnapshot = {
  monthId: string;
  monthlyBudgetCents: number;
  spentCents: number;
  remainingCents: number;
  progress: number;
  partners: WidgetPartnerTotal[];
  updatedAt: string;
};

export const PARTNERS: Array<{ id: PartnerId; name: string }> = [
  { id: 'alex', name: 'Alex' },
  { id: 'jordan', name: 'Jordan' },
];

export const CATEGORIES: Array<{ id: CategoryId; name: string }> = [
  { id: 'groceries', name: 'Groceries' },
  { id: 'dining', name: 'Dining' },
  { id: 'home', name: 'Home' },
  { id: 'transport', name: 'Transport' },
  { id: 'utilities', name: 'Utilities' },
  { id: 'health', name: 'Health' },
  { id: 'fun', name: 'Fun' },
  { id: 'other', name: 'Other' },
];

export function getCurrentMonthId(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${year}-${month}`;
}

export function createDefaultBudget(monthId = getCurrentMonthId()): BudgetMonth {
  return {
    monthId,
    monthlyBudgetCents: 350000,
    expenses: [],
  };
}

export function getSpentCents(month: BudgetMonth) {
  return month.expenses.reduce((total, expense) => total + expense.amountCents, 0);
}

export function getRemainingCents(month: BudgetMonth) {
  return month.monthlyBudgetCents - getSpentCents(month);
}

export function getProgress(month: BudgetMonth) {
  if (month.monthlyBudgetCents <= 0) {
    return 0;
  }

  return Math.min(getSpentCents(month) / month.monthlyBudgetCents, 1);
}

export function getPartnerTotal(month: BudgetMonth, partnerId: PartnerId) {
  return month.expenses
    .filter((expense) => expense.paidBy === partnerId)
    .reduce((total, expense) => total + expense.amountCents, 0);
}

export function getCategoryTotal(month: BudgetMonth, categoryId: CategoryId) {
  return month.expenses
    .filter((expense) => expense.category === categoryId)
    .reduce((total, expense) => total + expense.amountCents, 0);
}

export function toWidgetSnapshot(month: BudgetMonth): BudgetWidgetSnapshot {
  return {
    monthId: month.monthId,
    monthlyBudgetCents: month.monthlyBudgetCents,
    spentCents: getSpentCents(month),
    remainingCents: getRemainingCents(month),
    progress: getProgress(month),
    partners: PARTNERS.map((partner) => ({
      ...partner,
      totalCents: getPartnerTotal(month, partner.id),
    })),
    updatedAt: new Date().toISOString(),
  };
}

export function formatMoney(cents: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits,
    minimumFractionDigits: maximumFractionDigits,
  }).format(cents / 100);
}

export function parseMoneyToCents(value: string) {
  const normalized = value.replace(/[$,\s]/g, '');
  const parsed = Number(normalized);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return Math.round(parsed * 100);
}

export function monthDisplayName(monthId: string) {
  const [year, month] = monthId.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1, 1);

  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(date);
}
