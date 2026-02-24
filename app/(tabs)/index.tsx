// ============================================================
// app/(tabs)/index.tsx
// Schermata principale: lista di tutte le transazioni
// raggruppate per data, con saldo e totali del periodo.
//
// Struttura:
//   - Header con nome app e selettore periodo
//   - Card riepilogo (entrate/uscite/saldo)
//   - Lista transazioni raggruppate per giorno
//   - Ogni gruppo mostra il totale del giorno
// ============================================================

import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, SectionList, TouchableOpacity,
  useColorScheme, RefreshControl, Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTransactions } from '../../context/TransactionContext';
import { Colors } from '../../constants/theme';
import { formatCurrency, formatDate, groupByDate } from '../../utils/currency';
import { IconSymbol } from '../../components/IconSymbol';
import { GlassCard } from '../../components/GlassCard';
import { Transaction } from '../../utils/database';

// ============================================================
// COMPONENTE: Riga singola transazione
// ============================================================
function TransactionRow({ item, onPress }: { item: Transaction; onPress: () => void }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const { categories, currency } = useTransactions();

  // Trova la categoria corrispondente
  const category = categories.find(c => c.id === item.category_id);

  // Determina il colore e il segno dell'importo
  const isIncome = item.type === 'income';
  const isTransfer = item.type === 'transfer';
  const amountColor = isIncome ? colors.income : isTransfer ? colors.transfer : colors.text;
  const amountPrefix = isIncome ? '+ ' : '− ';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.transactionRow,
        { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {/* Icona categoria */}
      <View style={[styles.categoryIcon, { backgroundColor: (category?.color ?? '#8E8E93') + '22' }]}>
        <IconSymbol
          name={category?.icon ?? 'questionmark.circle.fill'}
          androidName={category?.androidIcon ?? 'help'}
          size={20}
          color={category?.color ?? '#8E8E93'}
        />
      </View>

      {/* Info transazione */}
      <View style={styles.transactionInfo}>
        <Text style={[styles.categoryName, { color: colors.text }]}>
          {category?.name ?? item.category_id}
        </Text>
        {/* Mostra etichetta e/o beneficiario se presenti */}
        {(item.label || item.beneficiary) && (
          <View style={styles.metaRow}>
            {item.label && (
              <View style={styles.labelChip}>
                <IconSymbol name="tag.fill" androidName="label" size={10} color={colors.accent} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{item.label}</Text>
              </View>
            )}
            {item.beneficiary && (
              <View style={styles.labelChip}>
                <IconSymbol name="person.fill" androidName="person" size={10} color={colors.textSecondary} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{item.beneficiary}</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Importo */}
      <Text style={[styles.amount, { color: amountColor }]}>
        {amountPrefix}{formatCurrency(item.amount, item.currency)}
      </Text>
    </Pressable>
  );
}

// ============================================================
// COMPONENTE: Header di una sezione (un giorno)
// ============================================================
function DayHeader({ date, items }: { date: string; items: Transaction[] }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const { currency } = useTransactions();

  // Calcola il totale netto del giorno (entrate - uscite)
  const dayTotal = items.reduce((acc, t) => {
    if (t.type === 'income') return acc + t.amount;
    if (t.type === 'expense') return acc - t.amount;
    return acc;
  }, 0);

  return (
    <View style={[styles.dayHeader, { backgroundColor: colors.background }]}>
      <Text style={[styles.dayTitle, { color: colors.textSecondary }]}>
        {formatDate(date, 'full')}
      </Text>
      <View style={[
        styles.dayTotalBadge,
        { backgroundColor: dayTotal >= 0 ? colors.income + '22' : colors.expense + '22' },
      ]}>
        <Text style={[
          styles.dayTotal,
          { color: dayTotal >= 0 ? colors.income : colors.expense },
        ]}>
          {dayTotal >= 0 ? '+ ' : '− '}{formatCurrency(Math.abs(dayTotal), currency)}
        </Text>
      </View>
    </View>
  );
}

// ============================================================
// COMPONENTE: Card riepilogo entrate/uscite/saldo
// ============================================================
function SummaryCard() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const { stats, currency, period, setPeriod } = useTransactions();

  const periods: Array<{ key: 'month' | '3months' | 'year' | 'all'; label: string }> = [
    { key: 'month', label: 'Mese' },
    { key: '3months', label: '90gg' },
    { key: 'year', label: 'Anno' },
    { key: 'all', label: 'Tutto' },
  ];

  return (
    <GlassCard style={styles.summaryCard} borderRadius={20}>
      {/* Selettore periodo */}
      <View style={styles.periodSelector}>
        {periods.map(p => (
          <TouchableOpacity
            key={p.key}
            onPress={() => setPeriod(p.key)}
            style={[
              styles.periodBtn,
              period === p.key && { backgroundColor: colors.accent + '33' },
            ]}
          >
            <Text style={[
              styles.periodLabel,
              { color: period === p.key ? colors.accent : colors.textSecondary },
            ]}>
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Grid 2x2 con statistiche */}
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Entrate</Text>
          <Text style={[styles.statValue, { color: colors.income }]}>
            {formatCurrency(stats.totalIncome, currency)}
          </Text>
        </View>
        <View style={[styles.statItem, styles.statRight]}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Spese</Text>
          <Text style={[styles.statValue, { color: colors.expense }]}>
            {formatCurrency(stats.totalExpense, currency)}
          </Text>
        </View>
        <View style={[styles.statItem, { marginTop: 12 }]}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Bilancio periodo</Text>
          <Text style={[
            styles.statValue,
            { color: stats.balance >= 0 ? colors.income : colors.expense },
          ]}>
            {stats.balance >= 0 ? '+ ' : '− '}{formatCurrency(Math.abs(stats.balance), currency)}
          </Text>
        </View>
      </View>
    </GlassCard>
  );
}

// ============================================================
// SCHERMATA PRINCIPALE
// ============================================================
export default function TransactionsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { transactions, isLoading, refresh } = useTransactions();

  // Raggruppa transazioni per data (array di { date, items })
  const grouped = groupByDate(transactions);

  // Converte nel formato SectionList: [{ title, data }]
  const sections = grouped.map(g => ({
    title: g.date,
    data: g.items,
  }));

  const handleTransactionPress = useCallback((t: Transaction) => {
    router.push({
      pathname: '/modals/transaction-detail',
      params: { id: String(t.id) },
    });
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        
        // Intestazione con card riepilogo
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + 60 }}>
            {/* Titolo schermata */}
            <Text style={[styles.screenTitle, { color: colors.text }]}>Transazioni</Text>
            <SummaryCard />
          </View>
        }
        
        // Nessuna transazione → messaggio vuoto
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <IconSymbol name="tray.fill" androidName="inbox" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Nessuna transazione
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Premi + per aggiungere la prima
            </Text>
          </View>
        }
        
        renderSectionHeader={({ section }) => (
          <DayHeader date={section.title} items={section.data} />
        )}
        
        renderItem={({ item }) => (
          <TransactionRow
            item={item}
            onPress={() => handleTransactionPress(item)}
          />
        )}
        
        // Pull-to-refresh
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refresh}
            tintColor={colors.accent}
          />
        }
        
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 },
        ]}
        
        stickySectionHeadersEnabled={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screenTitle: {
    fontSize: 34,
    fontWeight: '700',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  summaryCard: {
    marginHorizontal: 0,
    marginBottom: 16,
    padding: 16,
  },
  periodSelector: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  periodBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  periodLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
  },
  statRight: {
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 3,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '600',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 0,
  },
  dayTitle: {
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  dayTotalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  dayTotal: {
    fontSize: 12,
    fontWeight: '600',
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 3,
  },
  labelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontSize: 11,
  },
  amount: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 8,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: '600',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
  },
});
