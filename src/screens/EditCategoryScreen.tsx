import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useCategoryStore } from '../stores/categoryStore';
import { SWATCHES, theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'EditCategory'>;

export function EditCategoryScreen({ navigation, route }: Props) {
  const id = route.params?.id;
  const categories = useCategoryStore((s) => s.categories);
  const add = useCategoryStore((s) => s.add);
  const update = useCategoryStore((s) => s.update);
  const remove = useCategoryStore((s) => s.remove);

  const existing = id ? categories.find((c) => c.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [icon, setIcon] = useState(existing?.icon ?? '🛍️');
  const [color, setColor] = useState(existing?.color ?? SWATCHES[0]);
  const [budgetText, setBudgetText] = useState(
    existing?.monthly_budget != null ? String(existing.monthly_budget) : ''
  );

  const canSave = name.trim().length > 0;

  const onSave = async () => {
    if (!canSave) return;
    const parsedBudget = budgetText.trim() ? parseFloat(budgetText) : null;
    const budget =
      parsedBudget !== null && !isNaN(parsedBudget) ? parsedBudget : null;
    if (existing) {
      await update(existing.id, { name: name.trim(), icon, color, monthly_budget: budget });
    } else {
      await add({ name: name.trim(), icon, color, monthly_budget: budget });
    }
    navigation.goBack();
  };

  const onDelete = () => {
    if (!existing) return;
    Alert.alert('Delete Category', 'Expenses in this category will become uncategorized.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await remove(existing.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Groceries" />

        <Text style={styles.label}>Icon (Emoji)</Text>
        <TextInput
          style={[styles.input, { fontSize: 24, textAlign: 'center' }]}
          value={icon}
          onChangeText={setIcon}
          maxLength={4}
        />

        <Text style={styles.label}>Color</Text>
        <View style={styles.swatchRow}>
          {SWATCHES.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchActive]}
            />
          ))}
        </View>

        <Text style={styles.label}>Monthly Budget</Text>
        <TextInput
          style={styles.input}
          value={budgetText}
          onChangeText={setBudgetText}
          keyboardType="decimal-pad"
          placeholder="Optional, e.g. 250"
        />

        <Pressable
          style={[styles.button, !canSave && styles.disabled]}
          onPress={onSave}
          disabled={!canSave}
        >
          <Text style={styles.buttonText}>{existing ? 'Update Category' : 'Add Category'}</Text>
        </Pressable>

        {existing && (
          <Pressable
            style={[styles.button, { backgroundColor: theme.colors.danger }]}
            onPress={onDelete}
          >
            <Text style={styles.buttonText}>Delete Category</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16 },
  label: { fontSize: 12, fontWeight: '600', color: theme.colors.muted, marginTop: 12, marginBottom: 6, textTransform: 'uppercase' },
  input: {
    backgroundColor: theme.colors.card,
    padding: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
  },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: {
    width: 40, height: 40, borderRadius: 20,
    marginRight: 12, marginBottom: 12,
  },
  swatchActive: { borderWidth: 3, borderColor: theme.colors.text },
  button: {
    backgroundColor: theme.colors.primary,
    padding: 14, borderRadius: theme.radius,
    alignItems: 'center', marginTop: 24,
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.5 },
});
