import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Category } from '../types';

interface Props {
  category: Pick<Category, 'name' | 'icon' | 'color'> | null;
  small?: boolean;
}

export function CategoryBadge({ category, small }: Props) {
  if (!category) {
    return (
      <View style={[styles.badge, { backgroundColor: '#E5E7EB' }, small && styles.small]}>
        <Text style={styles.text}>❔ Uncategorized</Text>
      </View>
    );
  }
  return (
    <View style={[styles.badge, { backgroundColor: category.color + '22' }, small && styles.small]}>
      <Text style={[styles.text, { color: category.color }]}>
        {category.icon} {category.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  small: { paddingHorizontal: 8, paddingVertical: 2 },
  text: { fontWeight: '600', fontSize: 12 },
});
