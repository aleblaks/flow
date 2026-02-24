// ============================================================
// context/TransactionContext.tsx
// Stato globale dell'app, accessibile da qualsiasi schermo.
//
// Analogia: è come una bacheca centrale in ufficio dove
// tutti possono vedere e aggiornare le informazioni.
// Senza questo, ogni schermo dovrebbe "chiedere" al DB
// ogni volta - con questo, i dati sono già pronti.
// ============================================================

import React, {
  createContext, useContext, useEffect,
  useState, useCallback, ReactNode
} from 'react';
import {
  Transaction, Subscription,
  initDatabase, addTransaction, getTransactions,
  deleteTransaction, updateTransaction,
  addSubscription, getSubscriptions, deleteSubscription, updateSubscription,
  getExpensesByCategory, getDailyTotals, getTotals,
  getCustomCategories, addCustomCategory,
} from '../utils/database';
import { DEFAULT_CATEGORIES, Category } from '../constants/categories';
import { getDefaultCurrency, getDateRange } from '../utils/currency';

// ---- Tipo del Context ----------------------------------------
interface TransactionContextType {
  // Dati
  transactions: Transaction[];
  subscriptions: Subscription[];
  categories: Category[];
  currency: string;
  
  // Periodo di filtro attivo
  period: 'month' | '3months' | 'year' | 'all';
  setPeriod: (p: 'month' | '3months' | 'year' | 'all') => void;

  // Statistiche del periodo corrente
  stats: {
    totalIncome: number;
    totalExpense: number;
    balance: number;
    byCategory: Array<{ category_id: string; total: number }>;
    daily: Array<{ day: string; income: number; expense: number }>;
  };

  // Azioni
  createTransaction: (t: Omit<Transaction, 'id' | 'created_at'>) => void;
  removeTransaction: (id: number) => void;
  editTransaction: (id: number, t: Partial<Transaction>) => void;
  createSubscription: (s: Omit<Subscription, 'id' | 'created_at'>) => void;
  removeSubscription: (id: number) => void;
  editSubscription: (id: number, s: Partial<Subscription>) => void;
  addCategory: (c: Omit<Category, 'isCustom'>) => void;
  
  // Ricerca
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  
  // Stato loading
  isLoading: boolean;
  refresh: () => void;
}

const TransactionContext = createContext<TransactionContextType | null>(null);

// ---- Provider ------------------------------------------------
export function TransactionProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [period, setPeriod] = useState<'month' | '3months' | 'year' | 'all'>('month');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    byCategory: [] as Array<{ category_id: string; total: number }>,
    daily: [] as Array<{ day: string; income: number; expense: number }>,
  });

  // Valuta di default in base alla regione del dispositivo
  const currency = getDefaultCurrency();

  // Carica tutti i dati dal DB
  const loadData = useCallback(() => {
    setIsLoading(true);
    try {
      // Inizializza DB (crea tabelle se non esistono)
      initDatabase();

      // Carica transazioni
      const allTx = getTransactions();
      setTransactions(allTx);

      // Carica abbonamenti
      const subs = getSubscriptions();
      setSubscriptions(subs);

      // Carica categorie personalizzate e uniscile alle predefinite
      const customCats = getCustomCategories();
      const merged: Category[] = [
        ...DEFAULT_CATEGORIES,
        ...customCats.map(c => ({
          id: c.id,
          name: c.name,
          icon: c.icon,
          androidIcon: c.android_icon,
          color: c.color,
          parentId: c.parent_id,
          isCustom: true,
        })),
      ];
      setCategories(merged);

    } catch (e) {
      console.error('Errore caricamento dati:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Ricalcola le statistiche quando cambia il periodo o le transazioni
  const recalculateStats = useCallback(() => {
    const { from, to } = getDateRange(period);
    const totals = getTotals(from, to);
    const byCategory = getExpensesByCategory(from, to);
    const daily = getDailyTotals(from, to);
    
    setStats({
      totalIncome: totals.total_income,
      totalExpense: totals.total_expense,
      balance: totals.total_income - totals.total_expense,
      byCategory,
      daily,
    });
  }, [period, transactions]);

  // Init al primo avvio
  useEffect(() => { loadData(); }, []);

  // Ricalcola stats quando cambia periodo o transazioni
  useEffect(() => { recalculateStats(); }, [recalculateStats]);

  // ---- Azioni ------------------------------------------------

  const createTransaction = useCallback((t: Omit<Transaction, 'id' | 'created_at'>) => {
    addTransaction(t);
    // Ricarica transazioni dal DB per avere i dati aggiornati
    const updated = getTransactions();
    setTransactions(updated);
  }, []);

  const removeTransaction = useCallback((id: number) => {
    deleteTransaction(id);
    setTransactions(prev => prev.filter(t => t.id !== id));
  }, []);

  const editTransaction = useCallback((id: number, t: Partial<Transaction>) => {
    updateTransaction(id, t);
    const updated = getTransactions();
    setTransactions(updated);
  }, []);

  const createSubscription = useCallback((s: Omit<Subscription, 'id' | 'created_at'>) => {
    addSubscription(s);
    setSubscriptions(getSubscriptions());
  }, []);

  const removeSubscription = useCallback((id: number) => {
    deleteSubscription(id);
    setSubscriptions(prev => prev.filter(s => s.id !== id));
  }, []);

  const editSubscription = useCallback((id: number, s: Partial<Subscription>) => {
    updateSubscription(id, s);
    setSubscriptions(getSubscriptions());
  }, []);

  const addCategory = useCallback((c: Omit<Category, 'isCustom'>) => {
    addCustomCategory({
      id: c.id,
      name: c.name,
      icon: c.icon,
      android_icon: c.androidIcon,
      color: c.color,
      parent_id: c.parentId,
    });
    setCategories(prev => [...prev, { ...c, isCustom: true }]);
  }, []);

  return (
    <TransactionContext.Provider value={{
      transactions, subscriptions, categories, currency,
      period, setPeriod, stats,
      createTransaction, removeTransaction, editTransaction,
      createSubscription, removeSubscription, editSubscription,
      addCategory,
      searchQuery, setSearchQuery,
      isLoading, refresh: loadData,
    }}>
      {children}
    </TransactionContext.Provider>
  );
}

// ---- Hook di convenienza ------------------------------------
export function useTransactions() {
  const ctx = useContext(TransactionContext);
  if (!ctx) throw new Error('useTransactions deve essere usato dentro TransactionProvider');
  return ctx;
}
