import * as SQLite from 'expo-sqlite';
import type { Category, Expense, ExpenseFilter } from '../types';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync('spendwise.db');
  return dbInstance;
}

export async function createTables(): Promise<void> {
  const db = await openDatabase();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      monthly_budget REAL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pending'
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      category_id TEXT,
      name TEXT NOT NULL,
      business TEXT NOT NULL,
      price REAL NOT NULL,
      date_time TEXT NOT NULL,
      description TEXT,
      source TEXT NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      raw_notification TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date_time);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
    CREATE INDEX IF NOT EXISTS idx_expenses_sync ON expenses(sync_status);
    CREATE INDEX IF NOT EXISTS idx_categories_sync ON categories(sync_status);
  `);
}

function mapCategoryRow(row: any): Category {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    monthly_budget: row.monthly_budget,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapExpenseRow(row: any): Expense {
  return {
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id,
    name: row.name,
    business: row.business,
    price: row.price,
    date_time: row.date_time,
    description: row.description,
    source: row.source,
    sync_status: row.sync_status,
    raw_notification: row.raw_notification,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function upsertCategory(
  cat: Category,
  syncStatus: 'pending' | 'synced' = 'pending'
): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO categories
     (id, user_id, name, color, icon, monthly_budget, created_at, updated_at, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      cat.id,
      cat.user_id,
      cat.name,
      cat.color,
      cat.icon,
      cat.monthly_budget,
      cat.created_at,
      cat.updated_at,
      syncStatus,
    ]
  );
}

export async function upsertExpense(
  exp: Expense,
  syncStatus: 'pending' | 'synced' = 'pending'
): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO expenses
     (id, user_id, category_id, name, business, price, date_time, description,
      source, sync_status, raw_notification, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      exp.id,
      exp.user_id,
      exp.category_id,
      exp.name,
      exp.business,
      exp.price,
      exp.date_time,
      exp.description,
      exp.source,
      syncStatus,
      exp.raw_notification,
      exp.created_at,
      exp.updated_at,
    ]
  );
}

export async function deleteExpense(id: string): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(`DELETE FROM expenses WHERE id = ?`, [id]);
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(`UPDATE expenses SET category_id = NULL WHERE category_id = ?`, [id]);
  await db.runAsync(`DELETE FROM categories WHERE id = ?`, [id]);
}

export async function getAllCategories(): Promise<Category[]> {
  const db = await openDatabase();
  const rows = await db.getAllAsync<any>(`SELECT * FROM categories ORDER BY name ASC`);
  return rows.map(mapCategoryRow);
}

export async function getAllExpenses(filter?: ExpenseFilter): Promise<Expense[]> {
  const db = await openDatabase();
  const where: string[] = [];
  const params: any[] = [];

  if (filter?.category_id) {
    where.push('category_id = ?');
    params.push(filter.category_id);
  }
  if (filter?.startDate) {
    where.push('date_time >= ?');
    params.push(filter.startDate.toISOString());
  }
  if (filter?.endDate) {
    where.push('date_time <= ?');
    params.push(filter.endDate.toISOString());
  }
  if (filter?.search) {
    where.push('(name LIKE ? OR business LIKE ? OR description LIKE ?)');
    const term = `%${filter.search}%`;
    params.push(term, term, term);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM expenses ${whereSql} ORDER BY date_time DESC`,
    params
  );
  return rows.map(mapExpenseRow);
}

export async function getPendingExpenses(): Promise<Expense[]> {
  const db = await openDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM expenses WHERE sync_status = 'pending'`
  );
  return rows.map(mapExpenseRow);
}

export async function getPendingCategories(): Promise<Category[]> {
  const db = await openDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM categories WHERE sync_status = 'pending'`
  );
  return rows.map(mapCategoryRow);
}

export async function updateSyncStatus(
  table: 'expenses' | 'categories',
  id: string,
  status: 'pending' | 'synced'
): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(`UPDATE ${table} SET sync_status = ? WHERE id = ?`, [status, id]);
}

export async function getLastPullAt(): Promise<string | null> {
  const db = await openDatabase();
  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS sync_meta (key TEXT PRIMARY KEY, value TEXT)`
  );
  const row = await db.getFirstAsync<any>(
    `SELECT value FROM sync_meta WHERE key = 'last_pull_at'`
  );
  return row?.value ?? null;
}

export async function setLastPullAt(iso: string): Promise<void> {
  const db = await openDatabase();
  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS sync_meta (key TEXT PRIMARY KEY, value TEXT)`
  );
  await db.runAsync(
    `INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('last_pull_at', ?)`,
    [iso]
  );
}
