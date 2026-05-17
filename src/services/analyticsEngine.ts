import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subMonths,
  format,
  parseISO,
  eachDayOfInterval,
  isWithinInterval,
} from 'date-fns';
import type {
  Category,
  Expense,
  Period,
  CategorySpending,
  TimeSeriesPoint,
  BudgetEntry,
  MerchantTotal,
  DayOfWeekEntry,
} from '../types';

function periodInterval(period: Period | undefined): { start: Date; end: Date } | null {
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
    default:
      return null;
  }
}

export function filterByPeriod(expenses: Expense[], period?: Period): Expense[] {
  const interval = periodInterval(period);
  if (!interval) return expenses;
  return expenses.filter((e) => {
    try {
      return isWithinInterval(parseISO(e.date_time), interval);
    } catch {
      return false;
    }
  });
}

export function getSpendingByCategory(
  expenses: Expense[],
  categories: Category[],
  period?: Period
): CategorySpending[] {
  const scoped = filterByPeriod(expenses, period);
  const map = new Map<string, number>();
  for (const e of scoped) {
    const key = e.category_id ?? 'uncategorized';
    map.set(key, (map.get(key) ?? 0) + e.price);
  }
  const result: CategorySpending[] = [];
  for (const [catId, total] of map.entries()) {
    const cat = categories.find((c) => c.id === catId);
    if (cat) {
      result.push({ category: cat, total, color: cat.color, icon: cat.icon });
    } else {
      result.push({
        category: {
          id: 'uncategorized',
          user_id: '',
          name: 'Uncategorized',
          color: '#9CA3AF',
          icon: '❔',
          monthly_budget: null,
          created_at: '',
          updated_at: '',
        },
        total,
        color: '#9CA3AF',
        icon: '❔',
      });
    }
  }
  return result.sort((a, b) => b.total - a.total);
}

export function getSpendingOverTime(expenses: Expense[], period?: Period): TimeSeriesPoint[] {
  const scoped = filterByPeriod(expenses, period);
  const interval = periodInterval(period);
  if (!interval) {
    // group by day across full set
    const map = new Map<string, number>();
    for (const e of scoped) {
      const d = format(parseISO(e.date_time), 'yyyy-MM-dd');
      map.set(d, (map.get(d) ?? 0) + e.price);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date, total }));
  }
  const days = eachDayOfInterval(interval);
  const buckets = new Map<string, number>();
  for (const day of days) {
    buckets.set(format(day, 'yyyy-MM-dd'), 0);
  }
  for (const e of scoped) {
    const d = format(parseISO(e.date_time), 'yyyy-MM-dd');
    if (buckets.has(d)) buckets.set(d, (buckets.get(d) ?? 0) + e.price);
  }
  return [...buckets.entries()].map(([date, total]) => ({ date, total }));
}

export function getBudgetTracking(
  expenses: Expense[],
  categories: Category[]
): BudgetEntry[] {
  const scoped = filterByPeriod(expenses, 'month');
  return categories.map((cat) => {
    const spent = scoped
      .filter((e) => e.category_id === cat.id)
      .reduce((sum, e) => sum + e.price, 0);
    const isOverBudget = cat.monthly_budget != null && spent > cat.monthly_budget;
    return { category: cat, spent, budget: cat.monthly_budget, isOverBudget };
  });
}

export function getTopMerchants(
  expenses: Expense[],
  period?: Period,
  limit = 5
): MerchantTotal[] {
  const scoped = filterByPeriod(expenses, period);
  const map = new Map<string, { total: number; count: number }>();
  for (const e of scoped) {
    const key = e.business || 'Unknown';
    const cur = map.get(key) ?? { total: 0, count: 0 };
    cur.total += e.price;
    cur.count += 1;
    map.set(key, cur);
  }
  return [...map.entries()]
    .map(([merchant, v]) => ({ merchant, total: v.total, count: v.count }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export function getAverageTransaction(expenses: Expense[], period?: Period): number {
  const scoped = filterByPeriod(expenses, period);
  if (scoped.length === 0) return 0;
  const total = scoped.reduce((sum, e) => sum + e.price, 0);
  return total / scoped.length;
}

export function getLargestExpense(expenses: Expense[], period?: Period): Expense | null {
  const scoped = filterByPeriod(expenses, period);
  if (scoped.length === 0) return null;
  return scoped.reduce((max, e) => (e.price > max.price ? e : max), scoped[0]);
}

export function getDayOfWeekPattern(expenses: Expense[], period?: Period): DayOfWeekEntry[] {
  const scoped = filterByPeriod(expenses, period);
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const totals = new Array(7).fill(0) as number[];
  for (const e of scoped) {
    try {
      const dow = parseISO(e.date_time).getDay(); // 0=Sun
      const idx = dow === 0 ? 6 : dow - 1;
      totals[idx] += e.price;
    } catch {
      // skip
    }
  }
  return labels.map((day, i) => ({ day, total: totals[i] }));
}
