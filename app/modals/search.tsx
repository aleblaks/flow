// ============================================================
// app/modals/search.tsx
// Modal di ricerca - cerca tra tutte le transazioni.
// Si apre con un'animazione fade come la ricerca nativa iOS.
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, FlatList,
  TouchableOpacity, useColorScheme, Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTransactions } from '../../context/TransactionContext';
import { Colors } from '../../constants/theme';
import { formatCurrency, formatDate } from '../../utils/currency';
import { IconSymbol } from '../../components/IconSymbol';
import { Transaction, searchTransactions } from '../../utils/database';

export default function SearchModal() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { categories, currency } = useTransactions();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Transaction[]>([]);

  // Ricerca in tempo reale al cambio del query
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    // Piccolo debounce: attende 200ms prima di cercare
    const timer = setTimeout(() => {
      const found = searchTransactions(query.trim());
      setResults(found);
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleResultPress = (item: Transaction) => {
    Keyboard.dismiss();
    router.replace({
      pathname: '/modals/transaction-detail',
      params: { id: String(item.id) },
    });
  };

  const renderItem = ({ item }: { item: Transaction }) => {
    const cat = categories.find(c => c.id === item.category_id);
    const isIncome = item.type === 'income';
    const amountColor = isIncome ? colors.income : colors.expense;
    const prefix = isIncome ? '+ ' : '− ';

    return (
      <TouchableOpacity
        onPress={() => handleResultPress(item)}
        style={[styles.resultRow, { borderBottomColor: colors.border }]}
      >
        <View style={[styles.resultIcon, { backgroundColor: (cat?.color ?? colors.accent) + '22' }]}>
          <IconSymbol
            name={cat?.icon ?? 'questionmark.circle.fill'}
            androidName={cat?.androidIcon ?? 'help'}
            size={18}
            color={cat?.color ?? colors.accent}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.resultCat, { color: colors.text }]}>
            {cat?.name ?? item.category_id}
          </Text>
          <Text style={[styles.resultDate, { color: colors.textSecondary }]}>
            {formatDate(item.date, 'short')}
            {item.beneficiary ? ` · ${item.beneficiary}` : ''}
          </Text>
        </View>
        <Text style={[styles.resultAmount, { color: amountColor }]}>
          {prefix}{formatCurrency(item.amount, item.currency)}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Barra ricerca */}
      <View style={[styles.searchBar, { backgroundColor: colors.surface }]}>
        <IconSymbol name="magnifyingglass" androidName="search" size={18} color={colors.textSecondary} />
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder="Cerca transazioni..."
          placeholderTextColor={colors.textSecondary}
          style={[styles.searchInput, { color: colors.text }]}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.cancelText, { color: colors.accent }]}>Annulla</Text>
        </TouchableOpacity>
      </View>

      {/* Risultati */}
      {query.length >= 2 ? (
        results.length > 0 ? (
          <FlatList
            data={results}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            keyboardShouldPersistTaps="handled"
          />
        ) : (
          <View style={styles.noResults}>
            <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
              Nessun risultato per "{query}"
            </Text>
          </View>
        )
      ) : (
        <View style={styles.hint}>
          <IconSymbol name="magnifyingglass" androidName="search" size={36} color={colors.border} />
          <Text style={[styles.hintText, { color: colors.textSecondary }]}>
            Cerca per categoria, nota o beneficiario
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  cancelText: {
    fontSize: 16,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  resultIcon: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  resultCat: {
    fontSize: 15,
    fontWeight: '500',
  },
  resultDate: {
    fontSize: 12,
    marginTop: 2,
  },
  resultAmount: {
    fontSize: 15,
    fontWeight: '600',
  },
  noResults: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  noResultsText: {
    fontSize: 15,
  },
  hint: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  hintText: {
    fontSize: 15, textAlign: 'center', paddingHorizontal: 32,
  },
});
