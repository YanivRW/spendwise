import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format, parseISO } from 'date-fns';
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
import { filterByPeriod } from '../services/analyticsEngine';
import type { Period } from '../types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Expenses'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function ExpenseListScreen({ navigation }: Props) {
  const [period, setPeriod] = useState<Period>('month');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const expenses = useExpenseStore((s) => s.expenses);
  const loadExpenses = useExpenseStore((s) => s.loadExpenses);
  const categories = useCategoryStore((s) => s.categories);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const filtered = useMemo(() => {
    let res = filterByPeriod(expenses, period);
    if (categoryId) res = res.filter((e) => e.category_id === categoryId);
    if (search.trim()) {
      const term = search.toLowerCase();
      res = res.filter(
        (e) =>
          e.name.toLowerCase().includes(term) ||
          e.business.toLowerCase().includes(term) ||
          (e.description ?? '').toLowerCase().includes(term)
      );
    }
    return res;
  }, [expenses, period, categoryId, search]);

  // Group by date (yyyy-MM-dd)
  type Section = { date: string; items: typeof expenses };
  const sections = useMemo<Section[]>(() => {
    const map = new Map<string, typeof expenses>();
    for (const e of filtered) {
      const day = format(parseISO(e.date_time), 'yyyy-MM-dd');
      const arr = map.get(day) ?? [];
      arr.push(e);
      map.set(day, arr);
    }
    return [...map.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, items]) => ({ date, items }));
  }, [filtered]);

  type RowItem = { kind: 'header'; date: string } | { kind: 'row'; expense: (typeof expenses)[number] };
  const data: RowItem[] = useMemo(() => {
    const out: RowItem[] = [];
    for (const s of sections) {
      out.push({ kind: 'header', date: s.date });
      for (const exp of s.items) out.push({ kind: 'row', expense: exp });
    }
    return out;
  }, [sections]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Expenses</Text>
        <TextInput
          style={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder="Search"
          placeholderTextColor={theme.colors.muted}
        />
        <PeriodSelector value={period} onChange={setPeriod} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          <Pressable
            style={[styles.catChip, categoryId === null && styles.catChipActive]}
            onPress={() => setCategoryId(null)}
          >
            <Text style={[styles.catLabel, categoryId === null && styles.catLabelActive]}>All</Text>
          </Pressable>
          {categories.map((c) => {
            const active = categoryId === c.id;
            return (
              <Pressable
                key={c.id}
                style={[styles.catChip, { backgroundColor: active ? c.color : c.color + '22' }]}
                onPress={() => setCategoryId(c.id)}
              >
                <Text style={[styles.catLabel, { color: active ? '#fff' : c.color }]}>
                  {c.icon} {c.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item, idx) =>
          item.kind === 'header' ? `h-${item.date}` : `r-${item.expense.id}-${idx}`
        }
        renderItem={({ item }) => {
          if (item.kind === 'header') {
            return (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeaderText}>
                  {format(parseISO(item.date), 'EEE, MMM d, yyyy')}
                </Text>
              </View>
            );
          }
          const cat = categories.find((c) => c.id === item.expense.category_id) ?? null;
          return (
            <ExpenseRow
              expense={item.expense}
              category={cat}
              onPress={() => navigation.navigate('ExpenseDetail', { id: item.expense.id })}
            />
          );
        }}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No expenses match.</Text>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 100 }}
      />
      <FAB onPress={() => navigation.navigate('AddExpense')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  header: { padding: 16, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: '800', color: theme.colors.text, marginBottom: 12 },
  search: {
    backgroundColor: theme.colors.card,
    padding: 10,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
    marginBottom: 12,
  },
  catRow: { gap: 8, paddingVertical: 8 },
  catChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    backgroundColor: theme.colors.card,
    borderWidth: 1, borderColor: theme.colors.border,
    marginRight: 8,
  },
  catChipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  catLabel: { color: theme.colors.text, fontWeight: '500' },
  catLabelActive: { color: '#fff' },
  sectionHeader: {
    paddingHorizontal: 16, paddingVertical: 6,
    backgroundColor: theme.colors.background,
  },
  sectionHeaderText: { color: theme.colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { color: theme.colors.muted },
});
