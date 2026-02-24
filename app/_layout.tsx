// ============================================================
// app/_layout.tsx
// Layout radice dell'app. È il primo file che viene eseguito.
// Si occupa di:
//   1. Wrappare tutto nell'app con i Provider globali
//   2. Configurare i font
//   3. Impostare la StatusBar
//   4. Nascondere lo splash screen quando tutto è pronto
// ============================================================

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TransactionProvider } from '../context/TransactionContext';
import { useColorScheme } from 'react-native';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    // GestureHandlerRootView è richiesto da react-native-gesture-handler
    // Deve wrappare TUTTA l'app per funzionare correttamente
    <GestureHandlerRootView style={{ flex: 1 }}>
      
      {/* TransactionProvider mette i dati a disposizione di tutti gli schermi */}
      <TransactionProvider>
        
        {/* Stack navigator di Expo Router - gestisce la navigazione principale */}
        <Stack screenOptions={{ headerShown: false }}>
          {/* 
            "(tabs)" è una route speciale di Expo Router.
            Le parentesi indicano che è un "layout group" - 
            raggruppa le schermate che condividono la tab bar.
          */}
          <Stack.Screen name="(tabs)" />
          
          {/* 
            "modals" sono schermate che si aprono sopra le altre
            (es. il form per aggiungere una transazione)
          */}
          <Stack.Screen
            name="modals/add-transaction"
            options={{
              presentation: 'modal',      // Si apre dal basso come sheet
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="modals/add-subscription"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="modals/transaction-detail"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="modals/search"
            options={{
              presentation: 'modal',
              animation: 'fade',
            }}
          />
        </Stack>
        
        {/* StatusBar si adatta automaticamente al tema chiaro/scuro */}
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        
      </TransactionProvider>
    </GestureHandlerRootView>
  );
}
