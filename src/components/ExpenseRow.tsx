import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { format, parseISO } from 'date-fns';
import type { Expense, Category } from '../types';
import { theme } from '../theme';
import { SyncIndicator } from './SyncIndicator';

interface Props {
  expense: Expense;
  category: Category | null;
  onPress?: () => void;
}

export function ExpenseRow({ expense, category, onPress }: Props) {
  return (
    <Pressable style={styles.row} onPress={onPress} android_ripple={{ color: '#0000000D' }}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: (category?.color ?? '#9CA3AF') + '22' },
        ]}
      >
        <Text style={styles.iconText}>{category?.icon ?? '❔'}</Text>
      </View>
      <View style={styles.center}>
        <Text style={styles.name} numberOfLines={1}>{expense.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>
          {expense.business} · {format(parseISO(expense.date_time), 'MMM d, h:mm a')}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.amount}>${expense.price.toFixed(2)}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.source}>{expense.source === 'auto' ? 'AUTO' : 'MANUAL'}</Text>
          <SyncIndicator status={expense.sync_status} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  iconWrap: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 20 },
  center: { flex: 1 },
  name: { fontWeight: '600', color: theme.colors.text, fontSize: 15 },
  sub: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  amount: { fontWeight: '700', color: theme.colors.text, fontSize: 15 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  source: {
    fontSize: 9, fontWeight: '700',
    color: theme.colors.muted,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 4, paddingVertical: 1,
    borderRadius: 4,
    marginRight: 4,
  },
});
