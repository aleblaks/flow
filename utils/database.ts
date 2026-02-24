// ============================================================
// utils/database.ts
// Strato di accesso al database SQLite locale.
// Usa expo-sqlite per salvare i dati in modo persistente
// sul dispositivo, così sopravvivono alla chiusura dell'app.
//
// Analogia: è come un cassetto fisico dove metti i tuoi
// fogli - anche spegnendo la luce (chiudendo l'app)
// i fogli rimangono lì.
// ============================================================

import * as SQLite from 'expo-sqlite';

// Apre (o crea se non esiste) il file del database
const db = SQLite.openDatabaseSync('flow.db');

// ============================================================
// INIZIALIZZAZIONE - crea le tabelle se non esistono
// ============================================================
export function initDatabase(): void {
  db.execSync(`
    -- Tabella delle transazioni (spese, entrate, trasferimenti)
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('expense', 'income', 'transfer')),
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'EUR',
      category_id TEXT NOT NULL,
      account TEXT NOT NULL DEFAULT 'Contanti',
      date TEXT NOT NULL,           -- ISO string: "2026-02-21T10:30:00.000Z"
      note TEXT,
      beneficiary TEXT,
      label TEXT,
      location TEXT,
      is_recurring INTEGER DEFAULT 0, -- 0=no, 1=sì (boolean simulato in SQLite)
      recurring_interval TEXT,         -- 'daily'|'weekly'|'monthly'|'yearly'
      photo_uri TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Tabella abbonamenti/spese ricorrenti
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'EUR',
      category_id TEXT NOT NULL,
      billing_cycle TEXT NOT NULL CHECK(billing_cycle IN ('monthly', 'yearly', 'weekly')),
      next_billing_date TEXT NOT NULL, -- ISO string della prossima scadenza
      color TEXT,                      -- Colore personalizzato per l'abbonamento
      icon TEXT,                       -- SF Symbol o icona
      is_active INTEGER DEFAULT 1,     -- 0=disattivo, 1=attivo
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Tabella categorie personalizzate (aggiuntive a quelle predefinite)
    CREATE TABLE IF NOT EXISTS custom_categories (
      id TEXT PRIMARY KEY,             -- UUID generato lato app
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      android_icon TEXT NOT NULL,
      color TEXT NOT NULL,
      parent_id TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

// ============================================================
// TYPES - Tipi TypeScript che rispecchiano le tabelle
// ============================================================
export interface Transaction {
  id?: number;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  currency: string;
  category_id: string;
  account: string;
  date: string;
  note?: string;
  beneficiary?: string;
  label?: string;
  location?: string;
  is_recurring?: number;
  recurring_interval?: string;
  photo_uri?: string;
  created_at?: string;
}

export interface Subscription {
  id?: number;
  name: string;
  amount: number;
  currency: string;
  category_id: string;
  billing_cycle: 'monthly' | 'yearly' | 'weekly';
  next_billing_date: string;
  color?: string;
  icon?: string;
  is_active?: number;
  created_at?: string;
}

// ============================================================
// TRANSAZIONI - Operazioni CRUD
// ============================================================

/**
 * Aggiunge una nuova transazione al database.
 * Restituisce l'id della riga appena inserita.
 */
export function addTransaction(t: Omit<Transaction, 'id' | 'created_at'>): number {
  const result = db.runSync(
    `INSERT INTO transactions 
      (type, amount, currency, category_id, account, date, note, beneficiary, label, location, is_recurring, recurring_interval, photo_uri)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    t.type, t.amount, t.currency, t.category_id, t.account, t.date,
    t.note ?? null, t.beneficiary ?? null, t.label ?? null,
    t.location ?? null, t.is_recurring ?? 0, t.recurring_interval ?? null,
    t.photo_uri ?? null
  );
  return result.lastInsertRowId;
}

/**
 * Recupera tutte le transazioni, dalla più recente alla meno recente.
 * Opzionale: filtra per un range di date.
 */
export function getTransactions(fromDate?: string, toDate?: string): Transaction[] {
  if (fromDate && toDate) {
    return db.getAllSync<Transaction>(
      `SELECT * FROM transactions WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      fromDate, toDate
    );
  }
  return db.getAllSync<Transaction>(
    `SELECT * FROM transactions ORDER BY date DESC`
  );
}

/**
 * Cerca transazioni per testo (in nota, beneficiario, label).
 */
export function searchTransactions(query: string): Transaction[] {
  const q = `%${query}%`;
  return db.getAllSync<Transaction>(
    `SELECT * FROM transactions 
     WHERE note LIKE ? OR beneficiary LIKE ? OR label LIKE ? OR category_id LIKE ?
     ORDER BY date DESC`,
    q, q, q, q
  );
}

/**
 * Aggiorna una transazione esistente.
 */
export function updateTransaction(id: number, t: Partial<Transaction>): void {
  db.runSync(
    `UPDATE transactions SET
      type = COALESCE(?, type),
      amount = COALESCE(?, amount),
      currency = COALESCE(?, currency),
      category_id = COALESCE(?, category_id),
      account = COALESCE(?, account),
      date = COALESCE(?, date),
      note = ?,
      beneficiary = ?,
      label = ?
     WHERE id = ?`,
    t.type ?? null, t.amount ?? null, t.currency ?? null,
    t.category_id ?? null, t.account ?? null, t.date ?? null,
    t.note ?? null, t.beneficiary ?? null, t.label ?? null,
    id
  );
}

/**
 * Elimina una transazione per id.
 */
export function deleteTransaction(id: number): void {
  db.runSync(`DELETE FROM transactions WHERE id = ?`, id);
}

// ============================================================
// STATISTICHE - Query aggregate per i grafici
// ============================================================

/**
 * Somma totale di entrate e uscite per un periodo.
 * Restituisce { total_income, total_expense }.
 */
export function getTotals(fromDate: string, toDate: string): { total_income: number; total_expense: number } {
  const result = db.getFirstSync<{ total_income: number; total_expense: number }>(
    `SELECT 
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expense
     FROM transactions WHERE date >= ? AND date <= ?`,
    fromDate, toDate
  );
  return result ?? { total_income: 0, total_expense: 0 };
}

/**
 * Spese raggruppate per categoria.
 * Usato per il grafico a torta.
 */
export function getExpensesByCategory(fromDate: string, toDate: string): Array<{ category_id: string; total: number }> {
  return db.getAllSync<{ category_id: string; total: number }>(
    `SELECT category_id, SUM(amount) as total
     FROM transactions
     WHERE type = 'expense' AND date >= ? AND date <= ?
     GROUP BY category_id
     ORDER BY total DESC`,
    fromDate, toDate
  );
}

/**
 * Transazioni raggruppate per giorno.
 * Usato per il grafico a barre giornaliero.
 */
export function getDailyTotals(fromDate: string, toDate: string): Array<{ day: string; income: number; expense: number }> {
  return db.getAllSync<{ day: string; income: number; expense: number }>(
    `SELECT 
       DATE(date) as day,
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
     FROM transactions
     WHERE date >= ? AND date <= ?
     GROUP BY DATE(date)
     ORDER BY day ASC`,
    fromDate, toDate
  );
}

// ============================================================
// ABBONAMENTI - Operazioni CRUD
// ============================================================

export function addSubscription(s: Omit<Subscription, 'id' | 'created_at'>): number {
  const result = db.runSync(
    `INSERT INTO subscriptions (name, amount, currency, category_id, billing_cycle, next_billing_date, color, icon)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    s.name, s.amount, s.currency, s.category_id, s.billing_cycle,
    s.next_billing_date, s.color ?? null, s.icon ?? null
  );
  return result.lastInsertRowId;
}

export function getSubscriptions(): Subscription[] {
  return db.getAllSync<Subscription>(
    `SELECT * FROM subscriptions WHERE is_active = 1 ORDER BY next_billing_date ASC`
  );
}

export function updateSubscription(id: number, s: Partial<Subscription>): void {
  db.runSync(
    `UPDATE subscriptions SET
       name = COALESCE(?, name),
       amount = COALESCE(?, amount),
       billing_cycle = COALESCE(?, billing_cycle),
       next_billing_date = COALESCE(?, next_billing_date),
       is_active = COALESCE(?, is_active)
     WHERE id = ?`,
    s.name ?? null, s.amount ?? null, s.billing_cycle ?? null,
    s.next_billing_date ?? null, s.is_active ?? null, id
  );
}

export function deleteSubscription(id: number): void {
  db.runSync(`UPDATE subscriptions SET is_active = 0 WHERE id = ?`, id);
}

// ============================================================
// CATEGORIE PERSONALIZZATE
// ============================================================

export function addCustomCategory(c: {
  id: string; name: string; icon: string;
  android_icon: string; color: string; parent_id?: string;
}): void {
  db.runSync(
    `INSERT INTO custom_categories (id, name, icon, android_icon, color, parent_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    c.id, c.name, c.icon, c.android_icon, c.color, c.parent_id ?? null
  );
}

export function getCustomCategories(): Array<{
  id: string; name: string; icon: string;
  android_icon: string; color: string; parent_id?: string;
}> {
  return db.getAllSync(
    `SELECT id, name, icon, android_icon, color, parent_id FROM custom_categories`
  );
}
