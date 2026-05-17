import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';

import { AppNavigator, linkingConfig } from './src/navigation/AppNavigator';
import { useAuthStore } from './src/stores/authStore';
import { useCategoryStore } from './src/stores/categoryStore';
import { useExpenseStore } from './src/stores/expenseStore';
import { createTables } from './src/lib/db';
import { startNetworkListener, sync } from './src/services/syncService';

export default function App() {
  const session = useAuthStore((s) => s.session);
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const seed = useCategoryStore((s) => s.seed);
  const loadCategories = useCategoryStore((s) => s.loadCategories);
  const loadExpenses = useExpenseStore((s) => s.loadExpenses);

  useEffect(() => {
    (async () => {
      await createTables();
      await restoreSession();
      startNetworkListener();
    })();
  }, [restoreSession]);

  useEffect(() => {
    if (!session) return;
    (async () => {
      await loadCategories();
      await seed();
      await loadExpenses();
      sync().catch(() => {});
    })();
  }, [session, loadCategories, seed, loadExpenses]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer linking={linkingConfig}>
          <AppNavigator />
          <StatusBar style="auto" />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
