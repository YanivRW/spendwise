import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format, parseISO } from 'date-fns';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useExpenseStore } from '../stores/expenseStore';
import { useCategoryStore } from '../stores/categoryStore';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncIndicator } from '../components/SyncIndicator';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'ExpenseDetail'>;

export function ExpenseDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const expense = useExpenseStore((s) => s.expenses.find((e) => e.id === id));
  const remove = useExpenseStore((s) => s.remove);
  const category = useCategoryStore((s) =>
    expense ? s.categories.find((c) => c.id === expense.category_id) ?? null : null
  );

  if (!expense) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <Text style={styles.muted}>Expense not found.</Text>
      </SafeAreaView>
    );
  }

  const onDelete = () => {
    Alert.alert('Delete Expense', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await remove(expense.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.amount}>${expense.price.toFixed(2)}</Text>
        <Text style={styles.business}>{expense.business}</Text>
        <CategoryBadge category={category} />

        <View style={styles.card}>
          <Row label="Name" value={expense.name} />
          <Row label="Date & Time" value={format(parseISO(expense.date_time), 'PPpp')} />
          <Row label="Source" value={expense.source.toUpperCase()} />
          <Row label="Description" value={expense.description ?? '—'} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Sync</Text>
            <View style={styles.rowRight}>
              <SyncIndicator status={expense.sync_status} size={16} />
              <Text style={styles.rowValue}>  {expense.sync_status}</Text>
            </View>
          </View>
        </View>

        <Pressable
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          onPress={() => navigation.navigate('EditExpense', { id: expense.id })}
        >
          <Text style={styles.buttonText}>Edit</Text>
        </Pressable>
        <Pressable
          style={[styles.button, { backgroundColor: theme.colors.danger }]}
          onPress={onDelete}
        >
          <Text style={styles.buttonText}>Delete</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16 },
  amount: { fontSize: 40, fontWeight: '800', color: theme.colors.text, textAlign: 'center' },
  business: { fontSize: 18, color: theme.colors.muted, textAlign: 'center', marginBottom: 12 },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius,
    padding: 12,
    marginVertical: 12,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowLabel: { color: theme.colors.muted, fontWeight: '500' },
  rowRight: { flexDirection: 'row', alignItems: 'center' },
  rowValue: { color: theme.colors.text, fontWeight: '600', maxWidth: 220, textAlign: 'right' },
  button: {
    padding: 14, borderRadius: theme.radius,
    alignItems: 'center', marginTop: 12,
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  muted: { color: theme.colors.muted, padding: 16 },
});
