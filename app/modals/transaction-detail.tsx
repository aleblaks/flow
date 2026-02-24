// ============================================================
// app/modals/transaction-detail.tsx
// Modal che mostra i dettagli di una transazione.
// Permette di eliminare la transazione.
// ============================================================

import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  useColorScheme, Alert, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTransactions } from '../../context/TransactionContext';
import { Colors } from '../../constants/theme';
import { formatCurrency, formatDate } from '../../utils/currency';
import { GlassCard } from '../../components/GlassCard';
import { IconSymbol } from '../../components/IconSymbol';

export default function TransactionDetailModal() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, categories, currency, removeTransaction } = useTransactions();

  // Trova la transazione per id
  const transaction = transactions.find(t => String(t.id) === id);
  const category = categories.find(c => c.id === transaction?.category_id);

  if (!transaction) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text }}>Transazione non trovata</Text>
      </View>
    );
  }

  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';
  const amountColor = isIncome ? colors.income : isTransfer ? colors.transfer : colors.expense;
  const prefix = isIncome ? '+ ' : '− ';

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Elimina transazione',
      'Vuoi eliminare questa transazione? L\'azione non può essere annullata.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: () => {
            removeTransaction(transaction.id!);
            router.back();
          },
        },
      ]
    );
  };

  // Riga info generica
  const InfoRow = ({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) => (
    <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: valueColor ?? colors.text }]}>{value}</Text>
    </View>
  );

  const typeLabels: Record<string, string> = {
    income: 'Entrata',
    expense: 'Spesa',
    transfer: 'Trasferimento',
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Handle per il modal */}
      <View style={[styles.handle, { backgroundColor: colors.border }]} />

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }}>
        {/* Icona + importo grande */}
        <View style={styles.heroSection}>
          <View style={[styles.heroIcon, { backgroundColor: (category?.color ?? colors.accent) + '22' }]}>
            <IconSymbol
              name={category?.icon ?? 'questionmark.circle.fill'}
              androidName={category?.androidIcon ?? 'help'}
              size={36}
              color={category?.color ?? colors.accent}
            />
          </View>
          <Text style={[styles.heroAmount, { color: amountColor }]}>
            {prefix}{formatCurrency(transaction.amount, transaction.currency)}
          </Text>
          <Text style={[styles.heroCategory, { color: colors.textSecondary }]}>
            {category?.name ?? transaction.category_id}
          </Text>
          <Text style={[styles.heroDate, { color: colors.textSecondary }]}>
            {formatDate(transaction.date, 'full')}
          </Text>
        </View>

        {/* Card dettagli */}
        <GlassCard style={styles.detailCard} borderRadius={16}>
          <InfoRow label="Tipo" value={typeLabels[transaction.type] ?? transaction.type} />
          <InfoRow label="Conto" value={transaction.account} />
          {transaction.beneficiary && (
            <InfoRow label="Beneficiario" value={transaction.beneficiary} />
          )}
          {transaction.label && (
            <InfoRow label="Etichetta" value={transaction.label} valueColor={colors.accent} />
          )}
          {transaction.note && (
            <InfoRow label="Nota" value={transaction.note} />
          )}
          {transaction.location && (
            <InfoRow label="Luogo" value={transaction.location} />
          )}
        </GlassCard>

        {/* Pulsante elimina */}
        <TouchableOpacity
          onPress={handleDelete}
          style={[styles.deleteBtn, { backgroundColor: colors.expense + '22', borderColor: colors.expense + '44' }]}
        >
          <IconSymbol name="trash.fill" androidName="delete" size={18} color={colors.expense} />
          <Text style={[styles.deleteBtnText, { color: colors.expense }]}>Elimina transazione</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12, marginBottom: 8,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 6,
  },
  heroIcon: {
    width: 72, height: 72, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 8,
  },
  heroAmount: {
    fontSize: 36,
    fontWeight: '700',
  },
  heroCategory: {
    fontSize: 16,
    fontWeight: '500',
  },
  heroDate: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  detailCard: {
    marginBottom: 16,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLabel: { fontSize: 15 },
  infoValue: { fontSize: 15, fontWeight: '500' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  deleteBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
