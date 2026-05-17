import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { format, parseISO } from 'date-fns';
import { theme } from '../theme';
import type { Category, Expense, ExpenseSource } from '../types';
import { useCategoryStore } from '../stores/categoryStore';

export interface ExpenseFormValues {
  name: string;
  business: string;
  price: string;
  date_time: string; // ISO
  category_id: string | null;
  description: string;
}

interface Props {
  initial?: Partial<ExpenseFormValues>;
  source: ExpenseSource;
  submitLabel: string;
  onSubmit: (values: ExpenseFormValues) => Promise<void> | void;
  onCancel?: () => void;
}

export function ExpenseForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const categories = useCategoryStore((s) => s.categories);

  const [name, setName] = useState(initial?.name ?? '');
  const [business, setBusiness] = useState(initial?.business ?? '');
  const [price, setPrice] = useState(initial?.price ?? '');
  const [dateTime, setDateTime] = useState(
    initial?.date_time ?? new Date().toISOString()
  );
  const [dateText, setDateText] = useState(
    format(initial?.date_time ? parseISO(initial.date_time) : new Date(), 'yyyy-MM-dd HH:mm')
  );
  const [categoryId, setCategoryId] = useState<string | null>(initial?.category_id ?? null);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [submitting, setSubmitting] = useState(false);

  const canSubmit =
    name.trim().length > 0 &&
    business.trim().length > 0 &&
    !isNaN(parseFloat(price)) &&
    parseFloat(price) > 0;

  const handleDateBlur = () => {
    const parsed = new Date(dateText.replace(' ', 'T'));
    if (!isNaN(parsed.getTime())) {
      setDateTime(parsed.toISOString());
    }
  };

  const submit = async () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        business: business.trim(),
        price,
        date_time: dateTime,
        category_id: categoryId,
        description,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Name *</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Lunch" />

      <Text style={styles.label}>Business *</Text>
      <TextInput style={styles.input} value={business} onChangeText={setBusiness} placeholder="e.g. Chipotle" />

      <Text style={styles.label}>Price *</Text>
      <TextInput
        style={styles.input}
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />

      <Text style={styles.label}>Date & Time</Text>
      <TextInput
        style={styles.input}
        value={dateText}
        onChangeText={setDateText}
        onBlur={handleDateBlur}
        placeholder="YYYY-MM-DD HH:mm"
      />

      <Text style={styles.label}>Category</Text>
      <View style={styles.chipGrid}>
        <Pressable
          style={[styles.chip, categoryId === null && styles.chipActive]}
          onPress={() => setCategoryId(null)}
        >
          <Text style={[styles.chipText, categoryId === null && styles.chipTextActive]}>None</Text>
        </Pressable>
        {categories.map((c) => {
          const active = categoryId === c.id;
          return (
            <Pressable
              key={c.id}
              style={[
                styles.chip,
                { backgroundColor: active ? c.color : c.color + '22' },
              ]}
              onPress={() => setCategoryId(c.id)}
            >
              <Text style={[styles.chipText, { color: active ? '#fff' : c.color }]}>
                {c.icon} {c.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={description}
        onChangeText={setDescription}
        placeholder="Optional notes"
        multiline
      />

      <Pressable
        style={[styles.button, (!canSubmit || submitting) && styles.buttonDisabled]}
        onPress={submit}
        disabled={!canSubmit || submitting}
      >
        <Text style={styles.buttonText}>{submitting ? 'Saving...' : submitLabel}</Text>
      </Pressable>

      {onCancel && (
        <Pressable onPress={onCancel} style={styles.cancel}>
          <Text style={styles.cancelText}>Skip</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16, paddingBottom: 64 },
  label: { fontSize: 12, fontWeight: '600', color: theme.colors.muted, marginTop: 12, marginBottom: 6, textTransform: 'uppercase' },
  input: {
    backgroundColor: theme.colors.card,
    padding: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { color: theme.colors.text, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  button: {
    backgroundColor: theme.colors.primary,
    padding: 14,
    borderRadius: theme.radius,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontWeight: '600' },
  cancel: { alignItems: 'center', marginTop: 12, padding: 8 },
  cancelText: { color: theme.colors.muted },
});
