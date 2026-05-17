import NetInfo from '@react-native-community/netinfo';
import { supabase } from '../lib/supabase';
import {
  getPendingCategories,
  getPendingExpenses,
  updateSyncStatus,
  getLastPullAt,
  setLastPullAt,
} from '../lib/db';
import { useExpenseStore } from '../stores/expenseStore';
import { useCategoryStore } from '../stores/categoryStore';
import type { Category, Expense } from '../types';

let isSyncing = false;
let retryHandle: ReturnType<typeof setTimeout> | null = null;
let retryDelayMs = 1000;
const MAX_RETRY_MS = 30000;

function scheduleRetry() {
  if (retryHandle) clearTimeout(retryHandle);
  retryHandle = setTimeout(() => {
    retryHandle = null;
    sync().catch(() => {});
  }, retryDelayMs);
  retryDelayMs = Math.min(retryDelayMs * 2, MAX_RETRY_MS);
}

function resetBackoff() {
  retryDelayMs = 1000;
  if (retryHandle) {
    clearTimeout(retryHandle);
    retryHandle = null;
  }
}

export async function push(): Promise<void> {
  const pendingCats = await getPendingCategories();
  const pendingExps = await getPendingExpenses();

  if (pendingCats.length > 0) {
    const { error } = await supabase.from('categories').upsert(pendingCats);
    if (error) throw error;
    for (const c of pendingCats) {
      await updateSyncStatus('categories', c.id, 'synced');
    }
  }

  if (pendingExps.length > 0) {
    const { error } = await supabase.from('expenses').upsert(pendingExps);
    if (error) throw error;
    for (const e of pendingExps) {
      await updateSyncStatus('expenses', e.id, 'synced');
    }
  }
}

export async function pull(): Promise<void> {
  const lastPullAt = await getLastPullAt();
  const filterStr = lastPullAt ?? '1970-01-01T00:00:00.000Z';

  const catRes = await supabase
    .from('categories')
    .select('*')
    .gt('updated_at', filterStr);
  if (catRes.error) throw catRes.error;
  const remoteCats: Category[] = (catRes.data ?? []) as Category[];

  const expRes = await supabase
    .from('expenses')
    .select('*')
    .gt('updated_at', filterStr);
  if (expRes.error) throw expRes.error;
  const remoteExps: Expense[] = (expRes.data ?? []) as Expense[];

  if (remoteCats.length > 0) {
    await useCategoryStore.getState().applyRemote(remoteCats);
  }
  if (remoteExps.length > 0) {
    await useExpenseStore.getState().applyRemote(remoteExps);
  }

  await setLastPullAt(new Date().toISOString());
}

export async function sync(): Promise<void> {
  if (isSyncing) return;
  isSyncing = true;
  try {
    const net = await NetInfo.fetch();
    if (!net.isConnected) {
      isSyncing = false;
      return;
    }
    await push();
    await pull();
    resetBackoff();
  } catch (err) {
    scheduleRetry();
  } finally {
    isSyncing = false;
  }
}

let netUnsub: (() => void) | null = null;

export function startNetworkListener(): void {
  if (netUnsub) return;
  netUnsub = NetInfo.addEventListener((state) => {
    if (state.isConnected) {
      sync().catch(() => {});
    }
  });
}

export function stopNetworkListener(): void {
  if (netUnsub) {
    netUnsub();
    netUnsub = null;
  }
}
