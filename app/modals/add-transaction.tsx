// ============================================================
// app/modals/add-transaction.tsx
// Modal per aggiungere una nuova transazione.
//
// Struttura (come nelle foto):
//   1. Header: tipo (Entrata/Spesa/Trasferimento) + importo + conferma
//   2. Tastierino numerico personalizzato
//   3. Form dettagli: categoria, conto, data, note, ecc.
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, useColorScheme, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTransactions } from '../../context/TransactionContext';
import { Colors } from '../../constants/theme';
import { formatCurrency, getDefaultCurrency } from '../../utils/currency';
import { GlassCard } from '../../components/GlassCard';
import { IconSymbol } from '../../components/IconSymbol';
import { Category } from '../../constants/categories';

// ============================================================
// COMPONENTE: Tasto del tastierino
// ============================================================
function KeypadButton({
  label, onPress, isSpecial, icon,
}: {
  label?: string; onPress: () => void;
  isSpecial?: boolean; icon?: React.ReactNode;
}) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  return (
    <TouchableOpacity
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      activeOpacity={0.6}
      style={[
        styles.keypadBtn,
        {
          backgroundColor: isSpecial
            ? colors.surfaceSecondary
            : colors.surface,
        },
      ]}
    >
      {icon ?? (
        <Text style={[styles.keypadLabel, { color: colors.text }]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

// ============================================================
// COMPONENTE: Tastierino numerico
// ============================================================
function Keypad({
  value, onChange, onDone,
}: {
  value: string; onChange: (v: string) => void; onDone: () => void;
}) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  // Aggiunge una cifra o il separatore decimale
  const press = useCallback((key: string) => {
    if (key === '.' || key === ',') {
      // Solo un separatore decimale
      if (!value.includes('.') && !value.includes(',')) {
        onChange(value + '.');
      }
      return;
    }
    // Limite massimo di cifre
    if (value.replace('.', '').length >= 10) return;
    onChange(value === '0' ? key : value + key);
  }, [value, onChange]);

  // Cancella ultima cifra
  const backspace = useCallback(() => {
    if (value.length <= 1) {
      onChange('0');
    } else {
      onChange(value.slice(0, -1));
    }
  }, [value, onChange]);

  const keys = [
    ['7', '8', '9'],
    ['4', '5', '6'],
    ['1', '2', '3'],
    [',', '0', null], // null = backspace
  ];

  return (
    <View style={styles.keypad}>
      {keys.map((row, ri) => (
        <View key={ri} style={styles.keypadRow}>
          {row.map((key, ki) => {
            if (key === null) {
              return (
                <KeypadButton
                  key="back"
                  onPress={backspace}
                  isSpecial
                  icon={
                    <IconSymbol
                      name="delete.left.fill"
                      androidName="backspace"
                      size={20}
                      color={colors.text}
                    />
                  }
                />
              );
            }
            return (
              <KeypadButton key={key} label={key} onPress={() => press(key)} />
            );
          })}
        </View>
      ))}
    </View>
  );
}

// ============================================================
// SCHERMATA PRINCIPALE - Form transazione
// ============================================================

type TxType = 'expense' | 'income' | 'transfer';

export default function AddTransactionModal() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { createTransaction, categories, currency } = useTransactions();

  // Stato form
  const [type, setType] = useState<TxType>('expense');
  const [amount, setAmount] = useState('0');
  const [categoryId, setCategoryId] = useState('');
  const [account, setAccount] = useState('Contanti');
  const [note, setNote] = useState('');
  const [beneficiary, setBeneficiary] = useState('');
  const [label, setLabel] = useState('');
  const [showDetails, setShowDetails] = useState(false); // toggle tastierino/dettagli

  // Filtra categorie in base al tipo di transazione
  const filteredCats = categories.filter(c => {
    if (type === 'income') {
      // Mostra categorie di entrata
      const incomeCats = ['stipendio', 'freelance', 'investimenti', 'regalo', 'altro_entrata'];
      return incomeCats.includes(c.id) || c.isCustom;
    }
    // Spese e trasferimenti mostrano tutte tranne le entrate specifiche
    const incomeCats = ['stipendio', 'freelance', 'investimenti', 'regalo', 'altro_entrata'];
    return !incomeCats.includes(c.id) || c.isCustom;
  });

  const numericAmount = parseFloat(amount) || 0;

  // Colore dell'importo in base al tipo
  const amountColor = type === 'income' ? colors.income :
    type === 'transfer' ? colors.transfer : colors.text;

  // Prefisso dell'importo
  const amountPrefix = type === 'income' ? '+ ' : type === 'expense' ? '− ' : '';

  const handleSave = () => {
    if (numericAmount <= 0) {
      Alert.alert('Importo non valido', 'Inserisci un importo maggiore di zero');
      return;
    }
    if (!categoryId) {
      Alert.alert('Categoria mancante', 'Seleziona una categoria');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    createTransaction({
      type,
      amount: numericAmount,
      currency: getDefaultCurrency(),
      category_id: categoryId,
      account,
      date: new Date().toISOString(),
      note: note || undefined,
      beneficiary: beneficiary || undefined,
      label: label || undefined,
    });

    router.back();
  };

  const typeLabels: Record<TxType, string> = {
    income: 'Entrata',
    expense: 'Spesa',
    transfer: 'Trasfer.',
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ---- HEADER: tipo transazione + importo ---- */}
      <GlassCard style={[styles.header, { paddingTop: insets.top + 8 }]} borderRadius={0}>
        {/* Riga superiore: chiudi | tipo | conferma */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <IconSymbol name="xmark" androidName="close" size={16} color={colors.text} />
          </TouchableOpacity>

          {/* Selettore tipo */}
          <View style={styles.typeSelector}>
            {(['income', 'expense', 'transfer'] as TxType[]).map(t => (
              <TouchableOpacity
                key={t}
                onPress={() => setType(t)}
                style={styles.typeBtn}
              >
                <Text style={[
                  styles.typeLabel,
                  {
                    color: type === t ? colors.text : colors.textSecondary,
                    fontWeight: type === t ? '600' : '400',
                  },
                ]}>
                  {typeLabels[t]}
                </Text>
                {type === t && (
                  <View style={[styles.typeUnderline, { backgroundColor: colors.accent }]} />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Pulsante conferma */}
          <TouchableOpacity onPress={handleSave} style={[styles.confirmBtn, { backgroundColor: colors.accent }]}>
            <IconSymbol name="checkmark" androidName="check" size={18} color="white" />
          </TouchableOpacity>
        </View>

        {/* Importo grande */}
        <Text style={[styles.amountDisplay, { color: amountColor }]}>
          {amountPrefix}{formatCurrency(numericAmount, currency)}
        </Text>
      </GlassCard>

      {/* ---- CORPO: tastierino OPPURE dettagli ---- */}
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        
        {/* Selezione categoria (sempre visibile) */}
        <View style={styles.categoriesSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
            {filteredCats.filter(c => !c.parentId).map(cat => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setCategoryId(cat.id);
                }}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: categoryId === cat.id
                      ? cat.color + '33'
                      : colors.surface,
                    borderColor: categoryId === cat.id ? cat.color : colors.border,
                    borderWidth: 1,
                  },
                ]}
              >
                <IconSymbol name={cat.icon} androidName={cat.androidIcon} size={16} color={cat.color} />
                <Text style={[styles.catChipLabel, { color: colors.text }]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Toggle tastierino/dettagli */}
        <View style={[styles.toggleRow, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setShowDetails(false)}
            style={[styles.toggleBtn, !showDetails && { borderBottomColor: colors.accent, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.toggleLabel, { color: showDetails ? colors.textSecondary : colors.accent }]}>
              Importo
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowDetails(true)}
            style={[styles.toggleBtn, showDetails && { borderBottomColor: colors.accent, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.toggleLabel, { color: showDetails ? colors.accent : colors.textSecondary }]}>
              Dettagli
            </Text>
          </TouchableOpacity>
        </View>

        {!showDetails ? (
          // Tastierino numerico
          <Keypad value={amount} onChange={setAmount} onDone={() => setShowDetails(true)} />
        ) : (
          // Form dettagli
          <View style={styles.detailsForm}>
            {/* Campo conto */}
            <View style={[styles.formField, { borderBottomColor: colors.border }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Conto</Text>
              <TextInput
                value={account}
                onChangeText={setAccount}
                style={[styles.fieldInput, { color: colors.text }]}
                placeholder="Contanti"
                placeholderTextColor={colors.textSecondary}
              />
            </View>

            {/* Campo beneficiario */}
            <View style={[styles.formField, { borderBottomColor: colors.border }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Beneficiario</Text>
              <TextInput
                value={beneficiary}
                onChangeText={setBeneficiary}
                style={[styles.fieldInput, { color: colors.text }]}
                placeholder="es. Amazon"
                placeholderTextColor={colors.textSecondary}
              />
            </View>

            {/* Campo etichetta */}
            <View style={[styles.formField, { borderBottomColor: colors.border }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Etichetta</Text>
              <TextInput
                value={label}
                onChangeText={setLabel}
                style={[styles.fieldInput, { color: colors.text }]}
                placeholder="es. Vacanza"
                placeholderTextColor={colors.textSecondary}
              />
            </View>

            {/* Campo nota */}
            <View style={[styles.formField, { borderBottomColor: colors.border }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Nota</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                style={[styles.fieldInput, { color: colors.text }]}
                placeholder="Aggiungi una nota..."
                placeholderTextColor={colors.textSecondary}
                multiline
              />
            </View>

            {/* Pulsante salva */}
            <TouchableOpacity
              onPress={handleSave}
              style={[styles.saveBtn, { backgroundColor: colors.accent }]}
            >
              <IconSymbol name="checkmark" androidName="check" size={18} color="white" />
              <Text style={styles.saveBtnText}>Salva transazione</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(128,128,128,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 20,
  },
  typeBtn: {
    alignItems: 'center',
    paddingBottom: 4,
  },
  typeLabel: {
    fontSize: 16,
  },
  typeUnderline: {
    height: 2,
    width: '100%',
    marginTop: 2,
    borderRadius: 1,
  },
  confirmBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountDisplay: {
    fontSize: 40,
    fontWeight: '600',
    textAlign: 'right',
    paddingRight: 4,
  },
  categoriesSection: {
    paddingVertical: 12,
  },
  catScroll: {
    paddingHorizontal: 16,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  catChipLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  toggleRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  keypad: {
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 4,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: 4,
  },
  keypadBtn: {
    flex: 1,
    height: 60,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keypadLabel: {
    fontSize: 22,
    fontWeight: '500',
  },
  detailsForm: {
    padding: 16,
    gap: 0,
  },
  formField: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  fieldLabel: {
    fontSize: 15,
    width: 100,
  },
  fieldInput: {
    flex: 1,
    fontSize: 15,
    textAlign: 'right',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 24,
  },
  saveBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
