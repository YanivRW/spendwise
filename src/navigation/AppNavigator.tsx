import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import type {
  AuthStackParamList,
  MainTabParamList,
  RootStackParamList,
} from './types';

import { useAuthStore } from '../stores/authStore';

import { LoginScreen } from '../screens/auth/LoginScreen';
import { SignUpScreen } from '../screens/auth/SignUpScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';

import { DashboardScreen } from '../screens/DashboardScreen';
import { ExpenseListScreen } from '../screens/ExpenseListScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

import { AddExpenseScreen } from '../screens/AddExpenseScreen';
import { CategorizeScreen } from '../screens/CategorizeScreen';
import { ExpenseDetailScreen } from '../screens/ExpenseDetailScreen';
import { EditExpenseScreen } from '../screens/EditExpenseScreen';
import { CategoriesScreen } from '../screens/CategoriesScreen';
import { EditCategoryScreen } from '../screens/EditCategoryScreen';
import { NotificationPermissionScreen } from '../screens/NotificationPermissionScreen';

import { theme } from '../theme';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="SignUp" component={SignUpScreen} />
      <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </AuthStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: theme.colors.card },
        headerTitleStyle: { color: theme.colors.text },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarIcon: ({ color, size }) => {
          let icon: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Dashboard') icon = 'home-outline';
          else if (route.name === 'Expenses') icon = 'list-outline';
          else if (route.name === 'Analytics') icon = 'stats-chart-outline';
          else if (route.name === 'Settings') icon = 'settings-outline';
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="Dashboard" component={DashboardScreen} />
      <Tabs.Screen name="Expenses" component={ExpenseListScreen} />
      <Tabs.Screen name="Analytics" component={AnalyticsScreen} />
      <Tabs.Screen name="Settings" component={SettingsScreen} />
    </Tabs.Navigator>
  );
}

export function AppNavigator() {
  const session = useAuthStore((s) => s.session);

  if (!session) {
    return <AuthNavigator />;
  }

  return (
    <RootStack.Navigator screenOptions={{ headerStyle: { backgroundColor: theme.colors.card } }}>
      <RootStack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <RootStack.Group screenOptions={{ presentation: 'modal' }}>
        <RootStack.Screen name="AddExpense" component={AddExpenseScreen} options={{ title: 'Add Expense' }} />
        <RootStack.Screen name="Categorize" component={CategorizeScreen} options={{ title: 'Categorize' }} />
        <RootStack.Screen name="ExpenseDetail" component={ExpenseDetailScreen} options={{ title: 'Expense' }} />
        <RootStack.Screen name="EditExpense" component={EditExpenseScreen} options={{ title: 'Edit Expense' }} />
        <RootStack.Screen name="Categories" component={CategoriesScreen} options={{ title: 'Categories' }} />
        <RootStack.Screen name="EditCategory" component={EditCategoryScreen} options={{ title: 'Edit Category' }} />
        <RootStack.Screen
          name="NotificationPermission"
          component={NotificationPermissionScreen}
          options={{ title: 'Notification Access' }}
        />
      </RootStack.Group>
    </RootStack.Navigator>
  );
}

export const linkingConfig: any = {
  prefixes: ['spendwise://'],
  config: {
    screens: {
      MainTabs: {
        screens: {
          Dashboard: 'dashboard',
          Expenses: 'expenses',
          Analytics: 'analytics',
          Settings: 'settings',
        },
      },
      Categorize: {
        path: 'categorize',
        parse: {
          amount: (v: string) => v,
          merchant: (v: string) => v,
          timestamp: (v: string) => v,
        },
      },
      AddExpense: 'add',
    },
  },
};
