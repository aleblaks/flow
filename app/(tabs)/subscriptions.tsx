// ============================================================
// app/(tabs)/subscriptions.tsx
// Schermata abbonamenti ricorrenti.
//
// Funzionalità:
//   - Card riepilogo con costo mensile totale
//   - Lista abbonamenti con: nome, importo, ciclo, prossima scadenza
//   - Indicatore visivo se la scadenza è vicina (< 7 giorni)
//   - Swipe per eliminare (gesture handler)
//   - Pulsante + in alto (via FloatingButtons nel layout)
// ============================================================

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, useColorScheme,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle, useSharedValue,
  withTiming, runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTransactions } from '../../context/TransactionContext';
import { Colors } from '../../constants/theme';
import { formatCurrency, monthlyEquivalent } from '../../utils/currency';
import { GlassCard } from '../../components/GlassCard';
import { IconSymbol } from '../../components/IconSymbol';
import { Subscription } from '../../utils/database';

// ============================================================
// COMPONENTE: Card singolo abbonamento con swipe-to-delete
// ============================================================
function SubscriptionCard({ sub }: { sub: Subscription }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const { removeSubscription, currency, categories } = useTransactions();

  // Animazione di swipe
  const translateX = useSharedValue(0);
  const isRevealed = useSharedValue(false);
  const DELETE_THRESHOLD = -80;

  const category = categories.find(c => c.id === sub.category_id);

  // Calcola i giorni alla prossima scadenza
  const nextDate = new Date(sub.next_billing_date);
  const today = new Date();
  const daysUntil = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const isUrgent = daysUntil <= 7 && daysUntil >= 0;
  const isOverdue = daysUntil < 0;

  // Testo ciclo di fatturazione
  const cycleLabel: Record<string, string> = {
    monthly: 'mensile',
    yearly: 'annuale',
    weekly: 'settimanale',
  };

  // Gesture di swipe orizzontale per il pulsante elimina
  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((e) => {
      // Permetti solo lo swipe a sinistra
      if (e.translationX < 0) {
        translateX.value = Math.max(e.translationX, DELETE_THRESHOLD);
      } else if (isRevealed.value) {
        translateX.value = Math.min(e.translationX + DELETE_THRESHOLD, 0);
      }
    })
    .onEnd(() => {
      if (translateX.value < DELETE_THRESHOLD / 2) {
        // Rivela il pulsante elimina
        translateX.value = withTiming(DELETE_THRESHOLD);
        isRevealed.value = true;
      } else {
        // Chiudi
        translateX.value = withTiming(0);
        isRevealed.value = false;
      }
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Elimina abbonamento',
      `Vuoi eliminare "${sub.name}"?`,
      [
        { text: 'Annulla', style: 'cancel', onPress: () => {
          translateX.value = withTiming(0);
          isRevealed.value = false;
        }},
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => {
            if (sub.id) removeSubscription(sub.id);
          },
        },
      ]
    );
  };

  return (
    <View style={{ marginBottom: 12 }}>
      {/* Pulsante elimina (rivelato con swipe) */}
      <View style={[styles.deleteBtn, { backgroundColor: colors.expense }]}>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtnInner}>
          <IconSymbol name="trash.fill" androidName="delete" size={20} color="white" />
        </TouchableOpacity>
      </View>

      {/* Card principale scorrevole */}
      <GestureDetector gesture={swipeGesture}>
        <Animated.View style={animStyle}>
          <GlassCard style={styles.subCard} borderRadius={16}>
            <View style={styles.subRow}>
              {/* Icona */}
              <View style={[
                styles.subIcon,
                { backgroundColor: (sub.color ?? category?.color ?? colors.accent) + '22' }
              ]}>
                <IconSymbol
                  name={sub.icon ?? category?.icon ?? 'repeat.circle.fill'}
                  androidName={category?.androidIcon ?? 'autorenew'}
                  size={22}
                  color={sub.color ?? category?.color ?? colors.accent}
                />
              </View>

              {/* Info */}
              <View style={{ flex: 1 }}>
                <Text style={[styles.subName, { color: colors.text }]}>{sub.name}</Text>
                <Text style={[styles.subCycle, { color: colors.textSecondary }]}>
                  {cycleLabel[sub.billing_cycle] ?? sub.billing_cycle}
                </Text>
              </View>

              {/* Importo + scadenza */}
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.subAmount, { color: colors.text }]}>
                  {formatCurrency(sub.amount, sub.currency)}
                </Text>
                {/* Badge scadenza */}
                <View style={[
                  styles.dueBadge,
                  {
                    backgroundColor: isOverdue ? colors.expense + '33' :
                      isUrgent ? colors.accent + '33' : colors.border,
                  }
                ]}>
                  <Text style={[
                    styles.dueText,
                    {
                      color: isOverdue ? colors.expense :
                        isUrgent ? colors.accent : colors.textSecondary,
                    }
                  ]}>
                    {isOverdue
                      ? 'Scaduto'
                      : daysUntil === 0
                      ? 'Oggi'
                      : `${daysUntil}gg`}
                  </Text>
                </View>
              </View>
            </View>
          </GlassCard>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// ============================================================
// SCHERMATA PRINCIPALE ABBONAMENTI
// ============================================================
export default function SubscriptionsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { subscriptions, currency } = useTransactions();

  // Calcola costo mensile totale sommando tutti gli abbonamenti
  const totalMonthly = subscriptions.reduce((acc, s) => {
    return acc + monthlyEquivalent(s.amount, s.billing_cycle);
  }, 0);

  // Separa abbonamenti per scadenza
  const today = new Date();
  const upcoming = subscriptions.filter(s => {
    const d = new Date(s.next_billing_date);
    const days = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return days <= 7;
  });

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 80, paddingTop: insets.top + 60 }}
    >
      <Text style={[styles.screenTitle, { color: colors.text }]}>Abbonamenti</Text>

      {/* Card riepilogo mensile */}
      <GlassCard style={styles.summaryCard} borderRadius={20}>
        <View style={styles.summaryRow}>
          <View>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Costo mensile totale
            </Text>
            <Text style={[styles.summaryValue, { color: colors.accent }]}>
              {formatCurrency(totalMonthly, currency)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Abbonamenti attivi
            </Text>
            <Text style={[styles.summaryCount, { color: colors.text }]}>
              {subscriptions.length}
            </Text>
          </View>
        </View>

        {/* Costo annuale stimato */}
        <View style={[styles.yearlyRow, { borderTopColor: colors.border }]}>
          <Text style={[styles.yearlyLabel, { color: colors.textSecondary }]}>
            Costo annuale stimato
          </Text>
          <Text style={[styles.yearlyValue, { color: colors.text }]}>
            {formatCurrency(totalMonthly * 12, currency)}
          </Text>
        </View>
      </GlassCard>

      {/* Avvisi scadenza imminente */}
      {upcoming.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            In scadenza presto
          </Text>
          {upcoming.map(s => (
            <SubscriptionCard key={s.id} sub={s} />
          ))}
        </View>
      )}

      {/* Lista tutti gli abbonamenti */}
      <View style={styles.section}>
        {upcoming.length > 0 && (
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Tutti gli abbonamenti
          </Text>
        )}

        {subscriptions.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="repeat.circle.fill" androidName="autorenew" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Nessun abbonamento
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Tieni traccia di Netflix, Spotify e altri servizi
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/modals/add-subscription')}
              style={[styles.addBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.addBtnText}>Aggiungi abbonamento</Text>
            </TouchableOpacity>
          </View>
        ) : (
          subscriptions.map(s => (
            <SubscriptionCard key={s.id} sub={s} />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  screenTitle: {
    fontSize: 34,
    fontWeight: '700',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  summaryCard: {
    marginHorizontal: 16,
    padding: 16,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  summaryLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  summaryCount: {
    fontSize: 28,
    fontWeight: '700',
  },
  yearlyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  yearlyLabel: { fontSize: 13 },
  yearlyValue: { fontSize: 15, fontWeight: '600' },
  section: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  subCard: {
    padding: 14,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  subIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subName: {
    fontSize: 15,
    fontWeight: '600',
  },
  subCycle: {
    fontSize: 12,
    marginTop: 2,
  },
  subAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  dueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  dueText: {
    fontSize: 11,
    fontWeight: '600',
  },
  deleteBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnInner: {
    padding: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: '600',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  addBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  addBtnText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
});
