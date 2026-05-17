import { create } from 'zustand';
import type { Category } from '../types';
import {
  getAllCategories,
  upsertCategory,
  deleteCategory as dbDeleteCategory,
} from '../lib/db';
import { uuid, nowIso } from '../lib/id';
import { useAuthStore } from './authStore';

export const DEFAULT_CATEGORIES: Array<Pick<Category, 'name' | 'icon' | 'color'>> = [
  { name: 'Food', icon: '🍕', color: '#EF4444' },
  { name: 'Transport', icon: '🚌', color: '#3B82F6' },
  { name: 'Shopping', icon: '🛒', color: '#8B5CF6' },
  { name: 'Entertainment', icon: '🎬', color: '#F59E0B' },
  { name: 'Health', icon: '💊', color: '#22C55E' },
];

interface CategoryState {
  categories: Category[];
  isLoading: boolean;
  loadCategories: () => Promise<void>;
  add: (
    input: Omit<Category, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => Promise<Category | null>;
  update: (id: string, changes: Partial<Category>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  seed: () => Promise<void>;
  applyRemote: (cats: Category[]) => Promise<void>;
}

function getUserId(): string | null {
  return useAuthStore.getState().session?.user?.id ?? null;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoading: false,

  loadCategories: async () => {
    set({ isLoading: true });
    const cats = await getAllCategories();
    set({ categories: cats, isLoading: false });
  },

  add: async (input) => {
    const userId = getUserId();
    if (!userId) return null;
    const cat: Category = {
      id: uuid(),
      user_id: userId,
      name: input.name,
      color: input.color,
      icon: input.icon,
      monthly_budget: input.monthly_budget ?? null,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    await upsertCategory(cat, 'pending');
    set({ categories: [...get().categories, cat] });
    return cat;
  },

  update: async (id, changes) => {
    const existing = get().categories.find((c) => c.id === id);
    if (!existing) return;
    const merged: Category = {
      ...existing,
      ...changes,
      id: existing.id,
      user_id: existing.user_id,
      updated_at: nowIso(),
    };
    await upsertCategory(merged, 'pending');
    set({
      categories: get().categories.map((c) => (c.id === id ? merged : c)),
    });
  },

  remove: async (id) => {
    await dbDeleteCategory(id);
    set({ categories: get().categories.filter((c) => c.id !== id) });
  },

  seed: async () => {
    await get().loadCategories();
    if (get().categories.length > 0) return;
    const userId = getUserId();
    if (!userId) return;
    for (const def of DEFAULT_CATEGORIES) {
      await get().add({ ...def, monthly_budget: null });
    }
  },

  applyRemote: async (cats) => {
    for (const c of cats) {
      await upsertCategory(c, 'synced');
    }
    await get().loadCategories();
  },
}));
