import { create } from 'zustand';
import type { Expense, ExpenseFilter } from '../types';
import {
  getAllExpenses,
  upsertExpense,
  deleteExpense as dbDeleteExpense,
} from '../lib/db';
import { uuid, nowIso } from '../lib/id';
import { useAuthStore } from './authStore';
import { startOfMonth, startOfWeek, endOfMonth, endOfWeek, subMonths } from 'date-fns';

interface ExpenseState {
  expenses: Expense[];
  isLoading: boolean;
  currentFilter: ExpenseFilter | null;
  loadExpenses: (filter?: ExpenseFilter) => Promise<void>;
  add: (
    input: Omit<
      Expense,
      'id' | 'user_id' | 'sync_status' | 'created_at' | 'updated_at'
    >
  ) => Promise<Expense | null>;
  update: (id: string, changes: Partial<Expense>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  applyRemote: (expenses: Expense[]) => Promise<void>;
}

function getUserId(): string | null {
  return useAuthStore.getState().session?.user?.id ?? null;
}

export function periodRange(period?: ExpenseFilter['period'], startDate?: Date, endDate?: Date) {
  const now = new Date();
  switch (period) {
    case 'week':
      return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
    case 'month':
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case 'last_month': {
      const lm = subMonths(now, 1);
      return { start: startOfMonth(lm), end: endOfMonth(lm) };
    }
    case 'custom':
      return { start: startDate, end: endDate };
    default:
      return { start: undefined, end: undefined };
  }
}

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  expenses: [],
  isLoading: false,
  currentFilter: null,

  loadExpenses: async (filter) => {
    set({ isLoading: true, currentFilter: filter ?? null });
    const { start, end } = periodRange(filter?.period, filter?.startDate, filter?.endDate);
    const expenses = await getAllExpenses({
      ...filter,
      startDate: start ?? filter?.startDate,
      endDate: end ?? filter?.endDate,
    });
    set({ expenses, isLoading: false });
  },

  add: async (input) => {
    const userId = getUserId();
    if (!userId) return null;
    const expense: Expense = {
      id: uuid(),
      user_id: userId,
      category_id: input.category_id,
      name: input.name,
      business: input.business,
      price: input.price,
      date_time: input.date_time,
      description: input.description,
      source: input.source,
      sync_status: 'pending',
      raw_notification: input.raw_notification,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    await upsertExpense(expense, 'pending');
    set({ expenses: [expense, ...get().expenses] });
    return expense;
  },

  update: async (id, changes) => {
    const existing = get().expenses.find((e) => e.id === id);
    if (!existing) return;
    const merged: Expense = {
      ...existing,
      ...changes,
      id: existing.id,
      user_id: existing.user_id,
      sync_status: 'pending',
      updated_at: nowIso(),
    };
    await upsertExpense(merged, 'pending');
    set({
      expenses: get().expenses.map((e) => (e.id === id ? merged : e)),
    });
  },

  remove: async (id) => {
    await dbDeleteExpense(id);
    set({ expenses: get().expenses.filter((e) => e.id !== id) });
  },

  applyRemote: async (expenses) => {
    for (const e of expenses) {
      await upsertExpense(e, 'synced');
    }
    await get().loadExpenses(get().currentFilter ?? undefined);
  },
}));
