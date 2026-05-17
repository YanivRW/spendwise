import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { ExpenseForm } from '../components/ExpenseForm';
import { useExpenseStore } from '../stores/expenseStore';
import { parseAmountToNumber } from '../services/notificationParser';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Categorize'>;

export function CategorizeScreen({ navigation, route }: Props) {
  const { amount, merchant, timestamp } = route.params ?? {};
  const add = useExpenseStore((s) => s.add);

  const initialPrice = amount ? parseAmountToNumber(amount) : 0;
  const initialTs = timestamp ?? new Date().toISOString();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ExpenseForm
        source="auto"
        submitLabel="Save Expense"
        onCancel={() => navigation.goBack()}
        initial={{
          name: merchant ?? '',
          business: merchant ?? '',
          price: initialPrice > 0 ? String(initialPrice) : '',
          date_time: initialTs,
        }}
        onSubmit={async (v) => {
          await add({
            name: v.name,
            business: v.business,
            price: parseFloat(v.price),
            date_time: v.date_time,
            category_id: v.category_id,
            description: v.description || null,
            source: 'auto',
            raw_notification: JSON.stringify({ amount, merchant, timestamp }),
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
