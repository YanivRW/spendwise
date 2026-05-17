import React, { useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useCategoryStore } from '../stores/categoryStore';
import { FAB } from '../components/FAB';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Categories'>;

export function CategoriesScreen({ navigation }: Props) {
  const categories = useCategoryStore((s) => s.categories);
  const loadCategories = useCategoryStore((s) => s.loadCategories);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={categories}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate('EditCategory', { id: item.id })}
            android_ripple={{ color: '#0000000D' }}
          >
            <View style={[styles.iconWrap, { backgroundColor: item.color + '22' }]}>
              <Text style={styles.iconText}>{item.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.sub}>
                {item.monthly_budget != null
                  ? `Budget: $${item.monthly_budget.toFixed(2)}/mo`
                  : 'No budget set'}
              </Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        )}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Text style={styles.muted}>No categories. Tap + to add one.</Text>
          </View>
        )}
        contentContainerStyle={{ paddingVertical: 8, paddingBottom: 100 }}
      />
      <FAB onPress={() => navigation.navigate('EditCategory', {})} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  row: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14, backgroundColor: theme.colors.card,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  iconWrap: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 22 },
  name: { color: theme.colors.text, fontWeight: '600', fontSize: 16 },
  sub: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
  chev: { color: theme.colors.muted, fontSize: 22 },
  empty: { padding: 32, alignItems: 'center' },
  muted: { color: theme.colors.muted },
});
