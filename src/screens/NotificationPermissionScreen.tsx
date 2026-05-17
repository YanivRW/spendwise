import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'NotificationPermission'>;

export function NotificationPermissionScreen({ navigation }: Props) {
  const [status, setStatus] = useState<string>('unknown');

  useEffect(() => {
    Notifications.getPermissionsAsync().then((s) => setStatus(s.status));
  }, []);

  const requestPerm = async () => {
    const res = await Notifications.requestPermissionsAsync();
    setStatus(res.status);
  };

  const openNotifAccess = async () => {
    // Android Notification Listener Settings (used for bank-notification reading)
    try {
      await Linking.sendIntent('android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS');
    } catch {
      try {
        await Linking.openSettings();
      } catch {
        /* no-op */
      }
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>Notification Access</Text>
        <Text style={styles.body}>
          Spendwise can automatically detect expenses from your bank's push notifications.
          To enable this, you must grant Notification Access to Spendwise in Android settings.
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Current Permission Status</Text>
          <Text style={styles.value}>{status}</Text>
        </View>

        <Pressable style={styles.button} onPress={requestPerm}>
          <Text style={styles.buttonText}>Request Notification Permission</Text>
        </Pressable>

        <Pressable
          style={[styles.button, { backgroundColor: theme.colors.accent }]}
          onPress={openNotifAccess}
        >
          <Text style={styles.buttonText}>Open Notification Access Settings</Text>
        </Pressable>

        <Pressable style={styles.linkBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.link}>Back</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 24, flex: 1 },
  title: { fontSize: 24, fontWeight: '800', color: theme.colors.text, marginBottom: 12 },
  body: { color: theme.colors.muted, lineHeight: 20, marginBottom: 16 },
  card: {
    backgroundColor: theme.colors.card,
    padding: 14, borderRadius: theme.radius,
    borderWidth: 1, borderColor: theme.colors.border,
    marginBottom: 16,
  },
  label: { color: theme.colors.muted, fontSize: 12 },
  value: { color: theme.colors.text, fontWeight: '700', fontSize: 16, marginTop: 4 },
  button: {
    backgroundColor: theme.colors.primary,
    padding: 14, borderRadius: theme.radius,
    alignItems: 'center', marginBottom: 12,
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  linkBtn: { alignItems: 'center', marginTop: 12 },
  link: { color: theme.colors.primary },
});
