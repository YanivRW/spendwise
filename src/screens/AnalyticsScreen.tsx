import React, { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarChart, LineChart, PieChart } from 'react-native-chart-kit';
import { format, parseISO } from 'date-fns';
import { theme } from '../theme';
import { PeriodSelector } from '../components/PeriodSelector';
import { useExpenseStore } from '../stores/expenseStore';
import { useCategoryStore } from '../stores/categoryStore';
import {
  getAverageTransaction,
  getBudgetTracking,
  getDayOfWeekPattern,
  getLargestExpense,
  getSpendingByCategory,
  getSpendingOverTime,
  getTopMerchants,
} from '../services/analyticsEngine';
import type { Period } from '../types';

const chartConfig = {
  backgroundColor: theme.colors.card,
  backgroundGradientFrom: theme.colors.card,
  backgroundGradientTo: theme.colors.card,
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(79, 70, 229, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(17, 24, 39, ${opacity})`,
  propsForBackgroundLines: { stroke: theme.colors.border },
};

export function AnalyticsScreen() {
  const [period, setPeriod] = useState<Period>('month');
  const expenses = useExpenseStore((s) => s.expenses);
  const loadExpenses = useExpenseStore((s) => s.loadExpenses);
  const categories = useCategoryStore((s) => s.categories);
  const screenWidth = Dimensions.get('window').width - 32;

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const overTime = useMemo(() => getSpendingOverTime(expenses, period), [expenses, period]);
  const byCategory = useMemo(
    () => getSpendingByCategory(expenses, categories, period),
    [expenses, categories, period]
  );
  const budgets = useMemo(() => getBudgetTracking(expenses, categories), [expenses, categories]);
  const topMerchants = useMemo(() => getTopMerchants(expenses, period, 5), [expenses, period]);
  const avgTx = getAverageTransaction(expenses, period);
  const largest = getLargestExpense(expenses, period);
  const dow = useMemo(() => getDayOfWeekPattern(expenses, period), [expenses, period]);

  const lineData = {
    labels: overTime.map((p, i) =>
      i % Math.max(1, Math.floor(overTime.length / 6)) === 0 ? format(parseISO(p.date), 'M/d') : ''
    ),
    datasets: [{ data: overTime.length ? overTime.map((p) => p.total) : [0] }],
  };

  const pieData = byCategory.map((c) => ({
    name: c.category.name,
    population: c.total,
    color: c.color,
    legendFontColor: theme.colors.text,
    legendFontSize: 12,
  }));

  const dowData = {
    labels: dow.map((d) => d.day),
    datasets: [{ data: dow.map((d) => d.total) }],
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>Analytics</Text>
        <PeriodSelector value={period} onChange={setPeriod} />

        <Text style={styles.section}>Spending Over Time</Text>
        {overTime.length === 0 ? (
          <Empty />
        ) : (
          <LineChart
            data={lineData}
            width={screenWidth}
            height={200}
            chartConfig={chartConfig}
            bezier
            style={styles.chart}
          />
        )}

        <Text style={styles.section}>By Category</Text>
        {pieData.length === 0 ? (
          <Empty />
        ) : (
          <PieChart
            data={pieData}
            width={screenWidth}
            height={200}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="0"
            absolute
          />
        )}

        <Text style={styles.section}>Budget Tracking</Text>
        <View style={styles.card}>
          {budgets.length === 0 ? (
            <Text style={styles.muted}>No categories yet.</Text>
          ) : (
            budgets.map((b) => {
              const pct = b.budget ? Math.min(100, (b.spent / b.budget) * 100) : 0;
              return (
                <View key={b.category.id} style={styles.budgetRow}>
                  <View style={styles.budgetHead}>
                    <Text style={styles.budgetLabel}>{b.category.icon} {b.category.name}</Text>
                    <Text style={[styles.budgetVal, b.isOverBudget && { color: theme.colors.danger }]}>
                      ${b.spent.toFixed(2)} {b.budget ? `/ $${b.budget.toFixed(2)}` : '(no budget)'}
                    </Text>
                  </View>
                  <View style={styles.bar}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${pct}%`,
                          backgroundColor: b.isOverBudget ? theme.colors.danger : b.category.color,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>

        <Text style={styles.section}>Top Merchants</Text>
        <View style={styles.card}>
          {topMerchants.length === 0 ? (
            <Text style={styles.muted}>No merchants yet.</Text>
          ) : (
            topMerchants.map((m) => (
              <View key={m.merchant} style={styles.merchantRow}>
                <Text style={styles.merchantName} numberOfLines={1}>{m.merchant}</Text>
                <Text style={styles.merchantMeta}>{m.count}× · ${m.total.toFixed(2)}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Avg Transaction</Text>
            <Text style={styles.kpiValue}>${avgTx.toFixed(2)}</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Largest</Text>
            <Text style={styles.kpiValue}>${largest ? largest.price.toFixed(2) : '0.00'}</Text>
            {largest && <Text style={styles.muted} numberOfLines={1}>{largest.business}</Text>}
          </View>
        </View>

        <Text style={styles.section}>By Day of Week</Text>
        {dow.every((d) => d.total === 0) ? (
          <Empty />
        ) : (
          <BarChart
            data={dowData}
            width={screenWidth}
            height={200}
            yAxisLabel="$"
            yAxisSuffix=""
            chartConfig={chartConfig}
            fromZero
            style={styles.chart}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Empty() {
  return (
    <View style={styles.empty}>
      <Text style={styles.muted}>No data for this period.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, paddingBottom: 60 },
  header: { fontSize: 24, fontWeight: '800', color: theme.colors.text, marginBottom: 12 },
  section: { fontSize: 16, fontWeight: '700', color: theme.colors.text, marginTop: 24, marginBottom: 8 },
  chart: { borderRadius: theme.radius },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius,
    padding: 12,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  muted: { color: theme.colors.muted },
  budgetRow: { marginBottom: 12 },
  budgetHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  budgetLabel: { color: theme.colors.text, fontWeight: '600' },
  budgetVal: { color: theme.colors.text },
  bar: { height: 8, backgroundColor: theme.colors.border, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  merchantRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  merchantName: { flex: 1, color: theme.colors.text, fontWeight: '500' },
  merchantMeta: { color: theme.colors.muted },
  kpiRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  kpi: {
    flex: 1, backgroundColor: theme.colors.card, padding: 14,
    borderRadius: theme.radius, borderWidth: 1, borderColor: theme.colors.border,
    marginRight: 6,
  },
  kpiLabel: { color: theme.colors.muted, fontSize: 12 },
  kpiValue: { color: theme.colors.text, fontSize: 20, fontWeight: '700', marginTop: 4 },
  empty: { padding: 24, alignItems: 'center', backgroundColor: theme.colors.card, borderRadius: theme.radius },
});
