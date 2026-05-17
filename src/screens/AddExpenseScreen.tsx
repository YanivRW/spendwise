import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { ExpenseForm } from '../components/ExpenseForm';
import { useExpenseStore } from '../stores/expenseStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AddExpense'>;

export function AddExpenseScreen({ navigation }: Props) {
  const add = useExpenseStore((s) => s.add);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ExpenseForm
        source="manual"
        submitLabel="Save Expense"
        onSubmit={async (v) => {
          await add({
            name: v.name,
            business: v.business,
            price: parseFloat(v.price),
            date_time: v.date_time,
            category_id: v.category_id,
            description: v.description || null,
            source: 'manual',
            raw_notification: null,
          });
          navigation.goBack();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
});
