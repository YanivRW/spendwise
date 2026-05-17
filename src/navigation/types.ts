export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Expenses: undefined;
  Analytics: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  AddExpense: undefined;
  Categorize: { amount?: string; merchant?: string; timestamp?: string };
  ExpenseDetail: { id: string };
  EditExpense: { id: string };
  Categories: undefined;
  EditCategory: { id?: string };
  NotificationPermission: undefined;
};
