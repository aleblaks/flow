// ============================================================
// constants/theme.ts
// Definisce i colori e gli stili globali dell'app.
// Supporta sia dark mode che light mode in modo automatico.
// ============================================================

export const Colors = {
  dark: {
    background: '#000000',       // Sfondo principale (nero puro)
    surface: '#1C1C1E',          // Sfondo card/sezioni
    surfaceSecondary: '#2C2C2E', // Sfondo elementi secondari
    border: '#38383A',           // Bordi sottili
    text: '#FFFFFF',             // Testo principale
    textSecondary: '#8E8E93',    // Testo secondario/placeholder
    accent: '#F5A623',           // Colore principale (arancio/oro come nelle foto)
    accentSecondary: '#FF9500',  // Variante accent
    income: '#30D158',           // Verde per entrate
    expense: '#FF453A',          // Rosso per uscite
    transfer: '#0A84FF',         // Blu per trasferimenti
    tabBar: '#1C1C1E',           // Sfondo tab bar
  },
  light: {
    background: '#F2F2F7',
    surface: '#FFFFFF',
    surfaceSecondary: '#F2F2F7',
    border: '#C6C6C8',
    text: '#000000',
    textSecondary: '#6C6C70',
    accent: '#F5A623',
    accentSecondary: '#FF9500',
    income: '#34C759',
    expense: '#FF3B30',
    transfer: '#007AFF',
    tabBar: '#FFFFFF',
  },
};

// Colori assegnati alle categorie nel grafico a torta
export const CATEGORY_COLORS = [
  '#F5A623', '#FF6B6B', '#4ECDC4', '#45B7D1',
  '#96CEB4', '#DDA0DD', '#F0E68C', '#87CEEB',
  '#FFB347', '#98FB98', '#FF69B4', '#DEB887',
];
