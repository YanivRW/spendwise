import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useAuthStore } from '../stores/authStore';
import { theme } from '../theme';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Settings'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function SettingsScreen({ navigation }: Props) {
  const session = useAuthStore((s) => s.session);
  const signOut = useAuthStore((s) => s.signOut);
  const [notifStatus, setNotifStatus] = useState<string>('unknown');

  useEffect(() => {
    Notifications.getPermissionsAsync().then((s) => setNotifStatus(s.status));
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>Settings</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Signed in as</Text>
          <Text style={styles.value}>{session?.user?.email ?? '—'}</Text>
        </View>

        <Pressable
          style={styles.row}
          onPress={() => navigation.navigate('Categories')}
          android_ripple={{ color: '#0000000D' }}
        >
          <Text style={styles.rowText}>Manage Categories</Text>
          <Text style={styles.chev}>›</Text>
        </Pressable>

        <Pressable
          style={styles.row}
          onPress={() => navigation.navigate('NotificationPermission')}
          android_ripple={{ color: '#0000000D' }}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.rowText}>Notification Access</Text>
            <Text style={styles.subRow}>Status: {notifStatus}</Text>
          </View>
          <Text style={styles.chev}>›</Text>
        </Pressable>

        <Pressable
          style={styles.row}
          onPress={() => Linking.openSettings()}
          android_ripple={{ color: '#0000000D' }}
        >
          <Text style={styles.rowText}>Open System Settings</Text>
          <Text style={styles.chev}>›</Text>
        </Pressable>

        <Pressable
          style={[styles.row, styles.danger]}
          onPress={signOut}
          android_ripple={{ color: '#0000000D' }}
        >
          <Text style={[styles.rowText, { color: theme.colors.danger }]}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 16 },
  header: { fontSize: 24, fontWeight: '800', color: theme.colors.text, marginBottom: 16 },
  card: {
    backgroundColor: theme.colors.card,
    padding: 14,
    borderRadius: theme.radius,
    marginBottom: 12,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  label: { color: theme.colors.muted, fontSize: 12 },
  value: { color: theme.colors.text, fontSize: 16, marginTop: 2, fontWeight: '600' },
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.card, padding: 16, borderRadius: theme.radius,
    marginBottom: 8,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  rowText: { color: theme.colors.text, fontSize: 16, flex: 1 },
  subRow: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
  chev: { color: theme.colors.muted, fontSize: 22 },
  danger: { marginTop: 24 },
});
