import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  BudgetMonth,
  CATEGORIES,
  CategoryId,
  Expense,
  PARTNERS,
  PartnerId,
  formatMoney,
  getCategoryTotal,
  getCurrentMonthId,
  getPartnerTotal,
  getProgress,
  getRemainingCents,
  getSpentCents,
  monthDisplayName,
  parseMoneyToCents,
} from './src/budget';
import { loadBudgetMonth, saveBudgetMonth } from './src/storage';

export default function App() {
  const [budgetMonth, setBudgetMonth] = useState<BudgetMonth | null>(null);
  const [monthlyBudgetInput, setMonthlyBudgetInput] = useState('');
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [selectedPartner, setSelectedPartner] = useState<PartnerId>('alex');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('groceries');

  useEffect(() => {
    let isMounted = true;

    loadBudgetMonth().then((month) => {
      if (!isMounted) {
        return;
      }

      setBudgetMonth(month);
      setMonthlyBudgetInput(String(month.monthlyBudgetCents / 100));
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const sortedExpenses = useMemo(() => {
    return [...(budgetMonth?.expenses ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [budgetMonth?.expenses]);

  if (!budgetMonth) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#2563eb" />
        <Text style={styles.loadingText}>Loading your monthly budget...</Text>
      </View>
    );
  }

  const spentCents = getSpentCents(budgetMonth);
  const remainingCents = getRemainingCents(budgetMonth);
  const progress = getProgress(budgetMonth);

  const persistMonth = async (nextMonth: BudgetMonth) => {
    setBudgetMonth(nextMonth);
    await saveBudgetMonth(nextMonth);
  };

  const handleSaveMonthlyBudget = async () => {
    const cents = parseMoneyToCents(monthlyBudgetInput);

    if (cents === null || cents === 0) {
      Alert.alert('Set a budget', 'Enter a monthly budget greater than zero.');
      return;
    }

    await persistMonth({
      ...budgetMonth,
      monthlyBudgetCents: cents,
    });
  };

  const handleAddExpense = async () => {
    const amountCents = parseMoneyToCents(expenseAmount);

    if (amountCents === null || amountCents === 0) {
      Alert.alert('Add an amount', 'Enter a valid expense amount greater than zero.');
      return;
    }

    const category = CATEGORIES.find((item) => item.id === selectedCategory);
    const nextExpense: Expense = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: expenseTitle.trim() || category?.name || 'Expense',
      amountCents,
      category: selectedCategory,
      paidBy: selectedPartner,
      createdAt: new Date().toISOString(),
    };

    await persistMonth({
      ...budgetMonth,
      monthId: getCurrentMonthId(),
      expenses: [nextExpense, ...budgetMonth.expenses],
    });

    setExpenseTitle('');
    setExpenseAmount('');
  };

  const handleDeleteExpense = (expenseId: string) => {
    const expense = budgetMonth.expenses.find((item) => item.id === expenseId);

    Alert.alert('Delete expense?', expense?.title ?? 'This expense', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void persistMonth({
            ...budgetMonth,
            expenses: budgetMonth.expenses.filter((item) => item.id !== expenseId),
          });
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{monthDisplayName(budgetMonth.monthId)}</Text>
          <Text style={styles.title}>Couple Budget</Text>
          <Text style={styles.subtitle}>Track one shared monthly spending plan together.</Text>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryLabel}>Spent</Text>
              <Text style={styles.summaryValue}>{formatMoney(spentCents)}</Text>
            </View>
            <View style={styles.summaryRight}>
              <Text style={styles.summaryLabel}>Remaining</Text>
              <Text
                style={[
                  styles.summaryValue,
                  remainingCents < 0 ? styles.negativeValue : styles.positiveValue,
                ]}
              >
                {formatMoney(remainingCents)}
              </Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.progressCaption}>
            {Math.round(progress * 100)}% of {formatMoney(budgetMonth.monthlyBudgetCents)} used
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Monthly budget</Text>
          <View style={styles.inlineForm}>
            <TextInput
              keyboardType="decimal-pad"
              onChangeText={setMonthlyBudgetInput}
              placeholder="3500"
              style={[styles.input, styles.inlineInput]}
              value={monthlyBudgetInput}
            />
            <Pressable onPress={handleSaveMonthlyBudget} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Save</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add expense</Text>
          <TextInput
            onChangeText={setExpenseTitle}
            placeholder="What did you buy?"
            style={styles.input}
            value={expenseTitle}
          />
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={setExpenseAmount}
            placeholder="Amount"
            style={styles.input}
            value={expenseAmount}
          />
          <Text style={styles.fieldLabel}>Paid by</Text>
          <SegmentedOptions
            options={PARTNERS}
            selectedId={selectedPartner}
            onSelect={(id) => setSelectedPartner(id)}
          />
          <Text style={styles.fieldLabel}>Category</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((category) => (
              <Pressable
                key={category.id}
                onPress={() => setSelectedCategory(category.id)}
                style={[
                  styles.categoryChip,
                  selectedCategory === category.id && styles.selectedChip,
                ]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    selectedCategory === category.id && styles.selectedChipText,
                  ]}
                >
                  {category.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={handleAddExpense} style={styles.fullWidthButton}>
            <Text style={styles.primaryButtonText}>Add expense</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Couple split</Text>
          {PARTNERS.map((partner) => {
            const total = getPartnerTotal(budgetMonth, partner.id);
            const partnerProgress = spentCents > 0 ? total / spentCents : 0;

            return (
              <View key={partner.id} style={styles.totalRow}>
                <View style={styles.totalTextRow}>
                  <Text style={styles.totalName}>{partner.name}</Text>
                  <Text style={styles.totalAmount}>{formatMoney(total)}</Text>
                </View>
                <View style={styles.miniTrack}>
                  <View style={[styles.miniFill, { width: `${partnerProgress * 100}%` }]} />
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Categories</Text>
          {CATEGORIES.map((category) => {
            const total = getCategoryTotal(budgetMonth, category.id);

            if (total === 0) {
              return null;
            }

            return (
              <View key={category.id} style={styles.listRow}>
                <Text style={styles.listTitle}>{category.name}</Text>
                <Text style={styles.listAmount}>{formatMoney(total)}</Text>
              </View>
            );
          })}
          {budgetMonth.expenses.length === 0 ? (
            <Text style={styles.emptyText}>Categories appear after you add expenses.</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Recent expenses</Text>
          {sortedExpenses.length === 0 ? (
            <Text style={styles.emptyText}>No expenses yet. Add your first shared purchase.</Text>
          ) : (
            sortedExpenses.map((expense) => {
              const partner = PARTNERS.find((item) => item.id === expense.paidBy);
              const category = CATEGORIES.find((item) => item.id === expense.category);

              return (
                <Pressable
                  key={expense.id}
                  onLongPress={() => handleDeleteExpense(expense.id)}
                  style={styles.expenseRow}
                >
                  <View>
                    <Text style={styles.listTitle}>{expense.title}</Text>
                    <Text style={styles.listSubtitle}>
                      {partner?.name ?? 'Partner'} - {category?.name ?? 'Other'}
                    </Text>
                  </View>
                  <Text style={styles.listAmount}>{formatMoney(expense.amountCents)}</Text>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SegmentedOptions<T extends string>({
  options,
  selectedId,
  onSelect,
}: {
  options: Array<{ id: T; name: string }>;
  selectedId: T;
  onSelect: (id: T) => void;
}) {
  return (
    <View style={styles.segmentedControl}>
      {options.map((option) => {
        const isSelected = selectedId === option.id;

        return (
          <Pressable
            key={option.id}
            onPress={() => onSelect(option.id)}
            style={[styles.segment, isSelected && styles.selectedSegment]}
          >
            <Text style={[styles.segmentText, isSelected && styles.selectedSegmentText]}>
              {option.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f6fb',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#f3f6fb',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#475569',
    fontSize: 15,
  },
  content: {
    padding: 20,
    paddingBottom: 44,
  },
  header: {
    paddingTop: 42,
    paddingBottom: 20,
  },
  eyebrow: {
    color: '#2563eb',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  title: {
    color: '#0f172a',
    fontSize: 36,
    fontWeight: '800',
    marginTop: 6,
  },
  subtitle: {
    color: '#64748b',
    fontSize: 16,
    lineHeight: 22,
    marginTop: 8,
  },
  summaryCard: {
    backgroundColor: '#0f172a',
    borderRadius: 28,
    padding: 22,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryRight: {
    alignItems: 'flex-end',
  },
  summaryLabel: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 6,
  },
  positiveValue: {
    color: '#86efac',
  },
  negativeValue: {
    color: '#fca5a5',
  },
  progressTrack: {
    backgroundColor: '#334155',
    borderRadius: 999,
    height: 12,
    marginTop: 24,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: '#60a5fa',
    borderRadius: 999,
    height: '100%',
  },
  progressCaption: {
    color: '#cbd5e1',
    fontSize: 14,
    marginTop: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    marginTop: 16,
    padding: 18,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
  },
  sectionTitle: {
    color: '#0f172a',
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 14,
  },
  inlineForm: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  inlineInput: {
    flex: 1,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderColor: '#dbe4f0',
    borderRadius: 16,
    borderWidth: 1,
    color: '#0f172a',
    fontSize: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#2563eb',
    borderRadius: 16,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  fullWidthButton: {
    alignItems: 'center',
    backgroundColor: '#2563eb',
    borderRadius: 18,
    marginTop: 16,
    paddingVertical: 16,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  fieldLabel: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 4,
  },
  segmentedControl: {
    backgroundColor: '#e2e8f0',
    borderRadius: 16,
    flexDirection: 'row',
    marginBottom: 14,
    padding: 4,
  },
  segment: {
    alignItems: 'center',
    borderRadius: 12,
    flex: 1,
    paddingVertical: 10,
  },
  selectedSegment: {
    backgroundColor: '#ffffff',
  },
  segmentText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '700',
  },
  selectedSegmentText: {
    color: '#2563eb',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  selectedChip: {
    backgroundColor: '#dbeafe',
    borderColor: '#93c5fd',
  },
  categoryChipText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '700',
  },
  selectedChipText: {
    color: '#1d4ed8',
  },
  totalRow: {
    marginBottom: 14,
  },
  totalTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalName: {
    color: '#334155',
    fontSize: 16,
    fontWeight: '700',
  },
  totalAmount: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '800',
  },
  miniTrack: {
    backgroundColor: '#e2e8f0',
    borderRadius: 999,
    height: 8,
    overflow: 'hidden',
  },
  miniFill: {
    backgroundColor: '#60a5fa',
    borderRadius: 999,
    height: '100%',
  },
  listRow: {
    alignItems: 'center',
    borderBottomColor: '#eef2f7',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  expenseRow: {
    alignItems: 'center',
    borderBottomColor: '#eef2f7',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },
  listTitle: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
  listSubtitle: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 4,
  },
  listAmount: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 15,
    lineHeight: 21,
  },
});
