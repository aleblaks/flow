# 🌊 Flow – Guida Completa di Installazione e Setup

## Struttura file del progetto

```
flow/
├── app/
│   ├── _layout.tsx              ← Entry point, provider globali
│   ├── (tabs)/
│   │   ├── _layout.tsx          ← Tab bar + pulsanti flottanti (+ e cerca)
│   │   ├── index.tsx            ← Schermata Transazioni
│   │   ├── report.tsx           ← Schermata Rapporto/Grafici
│   │   └── subscriptions.tsx    ← Schermata Abbonamenti
│   └── modals/
│       ├── add-transaction.tsx  ← Modal aggiunta transazione
│       ├── add-subscription.tsx ← Modal aggiunta abbonamento
│       ├── transaction-detail.tsx ← Dettaglio transazione
│       └── search.tsx           ← Ricerca
├── components/
│   ├── GlassCard.tsx            ← Componente Liquid Glass (con fallback)
│   └── IconSymbol.tsx           ← Icone SF Symbols / Material Icons
├── constants/
│   ├── theme.ts                 ← Colori dark/light mode
│   └── categories.ts            ← Categorie predefinite
├── context/
│   └── TransactionContext.tsx   ← Stato globale app
├── utils/
│   ├── database.ts              ← SQLite – tutte le operazioni DB
│   └── currency.ts              ← Formattazione valuta e date
├── app.json                     ← Configurazione Expo
├── package.json                 ← Dipendenze
└── babel.config.js              ← Configurazione Babel
```

---

## Passo 1 – Prerequisiti

Prima di tutto, assicurati di avere installato:

- **Node.js 18+**: scaricalo da https://nodejs.org
  - Verifica: `node --version`
- **Expo CLI**:
  ```bash
  npm install -g expo-cli
  ```
- **Xcode** (solo macOS, per iOS): scaricalo dall'App Store
  - Necessario per il Liquid Glass nativo iOS 26
  - Versione minima: Xcode 16
- **Android Studio** (opzionale, per Android): https://developer.android.com/studio

---

## Passo 2 – Crea il progetto con Expo

```bash
# Crea una nuova app Expo con il template blank TypeScript
npx create-expo-app@latest flow --template blank-typescript

# Entra nella cartella
cd flow
```

Ora **copia tutti i file** che ti ho fornito nelle rispettive cartelle, rispettando la struttura mostrata sopra.

---

## Passo 3 – Installa le dipendenze

```bash
# Installa tutte le librerie necessarie
npx expo install \
  expo-glass-effect \
  expo-symbols \
  expo-blur \
  expo-haptics \
  expo-localization \
  expo-sqlite \
  expo-status-bar \
  react-native-reanimated \
  react-native-gesture-handler \
  react-native-safe-area-context \
  react-native-screens \
  react-native-svg \
  @expo/vector-icons \
  expo-router
```

> **Perché `npx expo install` e non `npm install`?**
> Expo install sceglie automaticamente la versione compatibile con il tuo SDK Expo. È come avere un meccanico che sceglie i pezzi di ricambio giusti per il tuo modello di auto.

---

## Passo 4 – Configura il progetto

### 4a. Aggiorna `package.json`
Assicurati che `"main"` punti a `"expo-router/entry"`:
```json
{
  "main": "expo-router/entry"
}
```

### 4b. Verifica `app.json`
Il file `app.json` già incluso ha:
- `"scheme": "flow"` → necessario per Expo Router
- `"plugins": ["expo-router", "expo-glass-effect"]` → attiva le funzionalità native
- `"UIDesignRequiresCompatibility": false` → necessario per il Liquid Glass su iOS 26

---

## Passo 5 – Build e run

### ▶️ Su simulatore iOS (richiede macOS + Xcode)

```bash
# Prima esegui il prebuild (genera il progetto Xcode nativo)
npx expo prebuild --platform ios

# Poi avvia su simulatore
npx expo run:ios
```

> **Nota sul Liquid Glass:** funziona SOLO su simulatore iOS 26+ o dispositivo fisico con iOS 26. Su iOS precedente il componente `GlassCard` usa automaticamente `BlurView` come fallback – non si rompe niente.

### ▶️ Su simulatore Android

```bash
npx expo prebuild --platform android
npx expo run:android
```

### ▶️ Con Expo Go (più semplice, ma senza Liquid Glass nativo)

```bash
npx expo start
```
Scansiona il QR con l'app Expo Go dal telefono. Il Liquid Glass apparirà come blur effect (fallback), tutto il resto funziona normalmente.

---

## Passo 6 – Struttura logica dell'app

### Come funziona il salvataggio dei dati
I dati vengono salvati con **SQLite** (libreria `expo-sqlite`) direttamente sul dispositivo. Non serve internet, non serve un server. I dati sopravvivono alla chiusura dell'app.

**File del database:** `flow.db` nella cartella dati dell'app.

### Come funziona il Liquid Glass
```
Avvio app
└─ isGlassEffectAPIAvailable()? ──YES──→ GlassView nativo (iOS 26)
                                  │
                                  NO
                                  └─ iOS? ──YES──→ BlurView (iOS < 26)
                                           │
                                           NO
                                           └─ View con overlay (Android)
```

### Come funziona la navigazione (Expo Router)
Expo Router usa la struttura delle cartelle per definire le route, esattamente come Next.js per il web:
- `app/(tabs)/index.tsx` → `/` (tab Transazioni)
- `app/(tabs)/report.tsx` → `/report` (tab Rapporto)
- `app/(tabs)/subscriptions.tsx` → `/subscriptions` (tab Abbonamenti)
- `app/modals/add-transaction.tsx` → `/modals/add-transaction` (modal)

---

## Passo 7 – Personalizzazioni facili

### Cambiare il colore accent
In `constants/theme.ts`, cambia il valore `accent`:
```typescript
accent: '#F5A623', // Cambia questo con il tuo colore preferito
```

### Aggiungere una categoria
In `constants/categories.ts`, aggiungi un oggetto all'array `DEFAULT_CATEGORIES`:
```typescript
{
  id: 'animali',
  name: 'Animali domestici',
  icon: 'pawprint.fill',        // Nome SF Symbol (cerca nell'app SF Symbols)
  androidIcon: 'pets',          // Nome Material Icon (icons.expo.fyi)
  color: '#FF8C69',
}
```

### Trovare i nomi delle icone
- **SF Symbols (iOS):** scarica l'app gratuita "SF Symbols" dall'App Store
- **Material Icons (Android):** vai su https://icons.expo.fyi

---

## Problemi comuni

### "Unable to resolve expo-glass-effect"
```bash
npx expo install expo-glass-effect
```

### "reanimated - worklet" error
Assicurati che `babel.config.js` abbia `'react-native-reanimated/plugin'` come ULTIMO plugin.

### Il Liquid Glass non si vede
- Controlla di essere su iOS 26+
- Verifica che `UIDesignRequiresCompatibility: false` sia in `app.json`
- Devi usare un **development build** (`npx expo run:ios`), non Expo Go

### Metro bundler non parte
```bash
npx expo start --clear
```
Il flag `--clear` pulisce la cache del bundler.

---

## Note tecniche per il futuro

- **Modificare il DB:** aggiungi colonne con `ALTER TABLE` in `utils/database.ts` nella funzione `initDatabase()`
- **Aggiungere un grafico:** usa `react-native-svg` (già installato) per disegnare nuovi SVG
- **Notifiche scadenze abbonamenti:** aggiungi `expo-notifications` e usa `expo-task-manager` per i background task
