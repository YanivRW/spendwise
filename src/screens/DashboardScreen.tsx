import React, { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PieChart } from 'react-native-chart-kit';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { theme } from '../theme';
import { PeriodSelector } from '../components/PeriodSelector';
import { ExpenseRow } from '../components/ExpenseRow';
import { FAB } from '../components/FAB';
import { useExpenseStore } from '../stores/expenseStore';
import { useCategoryStore } from '../stores/categoryStore';
import {
  filterByPeriod,
  getSpendingByCategory,
  getAverageTransaction,
  getLargestExpense,
} from '../services/analyticsEngine';
import type { Period } from '../types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Dashboard'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function DashboardScreen({ navigation }: Props) {
  const [period, setPeriod] = useState<Period>('month');
  const expenses = useExpenseStore((s) => s.expenses);
  const loadExpenses = useExpenseStore((s) => s.loadExpenses);
  const categories = useCategoryStore((s) => s.categories);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const scoped = useMemo(() => filterByPeriod(expenses, period), [expenses, period]);

  const totalSpent = scoped.reduce((s, e) => s + e.price, 0);
  const avgTx = getAverageTransaction(expenses, period);
  const largest = getLargestExpense(expenses, period);
  const count = scoped.length;
  const byCategory = useMemo(
    () => getSpendingByCategory(expenses, categories, period),
    [expenses, categories, period]
  );

  const chartData = byCategory.map((c) => ({
    name: c.category.name,
    population: c.total,
    color: c.color,
    legendFontColor: theme.colors.text,
    legendFontSize: 12,
  }));

  const screenWidth = Dimensions.get('window').width;

  const recent = expenses.slice(0, 5);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>Dashboard</Text>
        <PeriodSelector value={period} onChange={setPeriod} />

        <View style={styles.kpiRow}>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Total Spent</Text>
            <Text style={styles.kpiValue}>${totalSpent.toFixed(2)}</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Avg Tx</Text>
            <Text style={styles.kpiValue}>${avgTx.toFixed(2)}</Text>
          </View>
        </View>
        <View style={styles.kpiRow}>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Transactions</Text>
            <Text style={styles.kpiValue}>{count}</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Largest</Text>
            <Text style={styles.kpiValue}>${largest ? largest.price.toFixed(2) : '0.00'}</Text>
          </View>
        </View>

        <Text style={styles.section}>Spending by Category</Text>
        {chartData.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No data for this period.</Text>
          </View>
        ) : (
          <PieChart
            data={chartData}
            width={screenWidth - 32}
            height={200}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="0"
            absolute
          />
        )}

        <Text style={styles.section}>Recent</Text>
        <View style={styles.recentWrap}>
          {recent.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No expenses yet. Tap + to add one.</Text>
            </View>
          ) : (
            recent.map((e) => (
              <ExpenseRow
                key={e.id}
                expense={e}
                category={categories.find((c) => c.id === e.category_id) ?? null}
                onPress={() => navigation.navigate('ExpenseDetail', { id: e.id })}
              />
            ))
          )}
        </View>
      </ScrollView>
      <FAB onPress={() => navigation.navigate('AddExpense')} />
    </SafeAreaView>
  );
}

const chartConfig = {
  backgroundColor: theme.colors.card,
  backgroundGradientFrom: theme.colors.card,
  backgroundGradientTo: theme.colors.card,
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(79, 70, 229, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(17, 24, 39, ${opacity})`,
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, paddingBottom: 100 },
  header: { fontSize: 28, fontWeight: '800', color: theme.colors.text, marginBottom: 12 },
  kpiRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  kpi: {
    flex: 1,
    backgroundColor: theme.colors.card,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 6,
  },
  kpiLabel: { color: theme.colors.muted, fontSize: 12 },
  kpiValue: { color: theme.colors.text, fontSize: 20, fontWeight: '700', marginTop: 4 },
  section: { fontSize: 16, fontWeight: '700', color: theme.colors.text, marginTop: 24, marginBottom: 8 },
  recentWrap: { backgroundColor: theme.colors.card, borderRadius: theme.radius, overflow: 'hidden' },
  empty: { padding: 24, alignItems: 'center', backgroundColor: theme.colors.card, borderRadius: theme.radius },
  emptyText: { color: theme.colors.muted },
});
