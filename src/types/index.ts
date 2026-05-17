export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string; // hex
  icon: string; // emoji
  monthly_budget: number | null;
  created_at: string;
  updated_at: string;
}

export type ExpenseSource = 'auto' | 'manual';
export type SyncStatus = 'pending' | 'synced';

export interface Expense {
  id: string;
  user_id: string;
  category_id: string | null;
  name: string;
  business: string;
  price: number;
  date_time: string; // ISO
  description: string | null;
  source: ExpenseSource;
  sync_status: SyncStatus;
  raw_notification: string | null;
  created_at: string;
  updated_at: string;
}

export type Period = 'week' | 'month' | 'last_month' | 'custom';

export interface ExpenseFilter {
  category_id?: string;
  period?: Period;
  startDate?: Date;
  endDate?: Date;
  search?: string;
}

export interface CategorySpending {
  category: Category;
  total: number;
  color: string;
  icon: string;
}

export interface TimeSeriesPoint {
  date: string;
  total: number;
}

export interface BudgetEntry {
  category: Category;
  spent: number;
  budget: number | null;
  isOverBudget: boolean;
}

export interface MerchantTotal {
  merchant: string;
  total: number;
  count: number;
}

export interface DayOfWeekEntry {
  day: string;
  total: number;
}
