// ============================================================
// utils/currency.ts
// Funzioni per formattare importi in base alla valuta e
// alla lingua/regione del dispositivo.
// ============================================================

import * as Localization from 'expo-localization';

/**
 * Restituisce la valuta di default in base alla regione del dispositivo.
 * Esempi: IT → EUR, US → USD, GB → GBP
 */
export function getDefaultCurrency(): string {
  const region = Localization.getLocales()[0]?.regionCode ?? 'IT';
  
  // Mappa regione → valuta (le più comuni)
  const regionCurrencyMap: Record<string, string> = {
    IT: 'EUR', DE: 'EUR', FR: 'EUR', ES: 'EUR', PT: 'EUR',
    NL: 'EUR', BE: 'EUR', AT: 'EUR', FI: 'EUR', GR: 'EUR',
    US: 'USD', CA: 'CAD', AU: 'AUD',
    GB: 'GBP', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK',
    JP: 'JPY', CN: 'CNY', KR: 'KRW', BR: 'BRL', MX: 'MXN',
    IN: 'INR', RU: 'RUB', ZA: 'ZAR',
  };
  
  return regionCurrencyMap[region] ?? 'EUR';
}

/**
 * Formatta un numero come valuta localizzata.
 * Esempio: formatCurrency(1234.56, 'EUR', 'it') → "1.234,56 €"
 */
export function formatCurrency(
  amount: number,
  currency: string = getDefaultCurrency(),
  locale?: string
): string {
  const deviceLocale = locale ?? (Localization.getLocales()[0]?.languageTag ?? 'it-IT');
  
  try {
    return new Intl.NumberFormat(deviceLocale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    // Fallback nel caso la valuta non sia supportata da Intl
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * Formatta una data in modo leggibile.
 * Esempio: "2026-02-21" → "Sabato 21 febbraio 2026"
 */
export function formatDate(dateString: string, style: 'full' | 'short' = 'full'): string {
  const deviceLocale = Localization.getLocales()[0]?.languageTag ?? 'it-IT';
  const date = new Date(dateString);
  
  if (style === 'short') {
    return new Intl.DateTimeFormat(deviceLocale, {
      day: '2-digit', month: '2-digit', year: 'numeric',
    }).format(date);
  }
  
  return new Intl.DateTimeFormat(deviceLocale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(date);
}

/**
 * Raggruppa le transazioni per data (stringa "YYYY-MM-DD").
 * Ritorna un array di { date, transactions } ordinato per data desc.
 */
export function groupByDate<T extends { date: string }>(
  items: T[]
): Array<{ date: string; items: T[] }> {
  const map = new Map<string, T[]>();
  
  for (const item of items) {
    // Prende solo la parte data (YYYY-MM-DD) dall'ISO string
    const day = item.date.slice(0, 10);
    if (!map.has(day)) map.set(day, []);
    map.get(day)!.push(item);
  }
  
  // Converte la mappa in array ordinato
  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, items]) => ({ date, items }));
}

/**
 * Calcola il costo mensile di un abbonamento,
 * qualunque sia il ciclo di fatturazione.
 */
export function monthlyEquivalent(amount: number, cycle: 'monthly' | 'yearly' | 'weekly'): number {
  switch (cycle) {
    case 'yearly': return amount / 12;
    case 'weekly': return amount * 4.33; // Media settimane per mese
    default: return amount;
  }
}

/**
 * Genera i range di date per i periodi di filtro comuni.
 */
export function getDateRange(period: 'month' | '3months' | 'year' | 'all'): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString();
  
  switch (period) {
    case 'month': {
      const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      return { from, to };
    }
    case '3months': {
      const from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
      return { from, to };
    }
    case 'year': {
      const from = new Date(now.getFullYear(), 0, 1).toISOString();
      return { from, to };
    }
    default: {
      return { from: '2000-01-01T00:00:00.000Z', to };
    }
  }
}
