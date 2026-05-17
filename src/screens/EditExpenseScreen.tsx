import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { ExpenseForm } from '../components/ExpenseForm';
import { useExpenseStore } from '../stores/expenseStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'EditExpense'>;

export function EditExpenseScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const expense = useExpenseStore((s) => s.expenses.find((e) => e.id === id));
  const update = useExpenseStore((s) => s.update);

  if (!expense) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <Text style={styles.muted}>Expense not found.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ExpenseForm
        source={expense.source}
        submitLabel="Update Expense"
        initial={{
          name: expense.name,
          business: expense.business,
          price: String(expense.price),
          date_time: expense.date_time,
          category_id: expense.category_id,
          description: expense.description ?? '',
        }}
        onSubmit={async (v) => {
          await update(expense.id, {
            name: v.name,
            business: v.business,
            price: parseFloat(v.price),
            date_time: v.date_time,
            category_id: v.category_id,
            description: v.description || null,
          });
          navigation.goBack();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  muted: { color: theme.colors.muted, padding: 16 },
});
