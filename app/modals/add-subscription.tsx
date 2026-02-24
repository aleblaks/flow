// ============================================================
// app/modals/add-subscription.tsx
// Modal per aggiungere un nuovo abbonamento ricorrente.
// ============================================================

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, useColorScheme, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTransactions } from '../../context/TransactionContext';
import { Colors } from '../../constants/theme';
import { getDefaultCurrency } from '../../utils/currency';
import { GlassCard } from '../../components/GlassCard';
import { IconSymbol } from '../../components/IconSymbol';

// Servizi popolari predefiniti con icone e colori
const POPULAR_SERVICES = [
  { name: 'Netflix', icon: 'play.rectangle.fill', androidIcon: 'play-arrow', color: '#E50914' },
  { name: 'Spotify', icon: 'music.note', androidIcon: 'music-note', color: '#1DB954' },
  { name: 'Amazon Prime', icon: 'shippingbox.fill', androidIcon: 'local-shipping', color: '#FF9900' },
  { name: 'Apple iCloud', icon: 'icloud.fill', androidIcon: 'cloud', color: '#0071E3' },
  { name: 'Disney+', icon: 'sparkles', androidIcon: 'star', color: '#113CCF' },
  { name: 'YouTube Premium', icon: 'play.circle.fill', androidIcon: 'ondemand-video', color: '#FF0000' },
  { name: 'Microsoft 365', icon: 'doc.richtext.fill', androidIcon: 'description', color: '#D83B01' },
  { name: 'Adobe CC', icon: 'paintbrush.fill', androidIcon: 'brush', color: '#FF0000' },
];

type BillingCycle = 'monthly' | 'yearly' | 'weekly';

export default function AddSubscriptionModal() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { createSubscription, categories } = useTransactions();

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [categoryId, setCategoryId] = useState('abbonamenti');
  const [selectedIcon, setSelectedIcon] = useState('repeat.circle.fill');
  const [selectedAndroidIcon, setSelectedAndroidIcon] = useState('autorenew');
  const [selectedColor, setSelectedColor] = useState(colors.accent);

  // Calcola la prossima data di fatturazione (tra 1 ciclo da oggi)
  const getNextBillingDate = (): string => {
    const d = new Date();
    if (cycle === 'monthly') d.setMonth(d.getMonth() + 1);
    else if (cycle === 'yearly') d.setFullYear(d.getFullYear() + 1);
    else d.setDate(d.getDate() + 7);
    return d.toISOString();
  };

  const handleQuickSelect = (service: typeof POPULAR_SERVICES[0]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setName(service.name);
    setSelectedIcon(service.icon);
    setSelectedAndroidIcon(service.androidIcon);
    setSelectedColor(service.color);
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Nome mancante', 'Inserisci il nome del servizio');
      return;
    }
    const numAmount = parseFloat(amount.replace(',', '.'));
    if (!numAmount || numAmount <= 0) {
      Alert.alert('Importo non valido', 'Inserisci un importo valido');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    createSubscription({
      name: name.trim(),
      amount: numAmount,
      currency: getDefaultCurrency(),
      category_id: categoryId,
      billing_cycle: cycle,
      next_billing_date: getNextBillingDate(),
      color: selectedColor,
      icon: selectedIcon,
      is_active: 1,
    });

    router.back();
  };

  const cycleOptions: Array<{ key: BillingCycle; label: string }> = [
    { key: 'weekly', label: 'Sett.' },
    { key: 'monthly', label: 'Mensile' },
    { key: 'yearly', label: 'Annuale' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.closeBtn, { backgroundColor: colors.surface }]}>
          <IconSymbol name="xmark" androidName="close" size={16} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Nuovo abbonamento</Text>
        <TouchableOpacity onPress={handleSave} style={[styles.confirmBtn, { backgroundColor: colors.accent }]}>
          <IconSymbol name="checkmark" androidName="check" size={18} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Servizi popolari */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Servizi popolari
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.popularScroll}>
          {POPULAR_SERVICES.map(s => (
            <TouchableOpacity
              key={s.name}
              onPress={() => handleQuickSelect(s)}
              style={[
                styles.serviceChip,
                {
                  backgroundColor: name === s.name ? s.color + '22' : colors.surface,
                  borderColor: name === s.name ? s.color : colors.border,
                },
              ]}
            >
              <View style={[styles.serviceIcon, { backgroundColor: s.color + '22' }]}>
                <IconSymbol name={s.icon} androidName={s.androidIcon} size={18} color={s.color} />
              </View>
              <Text style={[styles.serviceName, { color: colors.text }]}>{s.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Form principale */}
        <GlassCard style={styles.formCard} borderRadius={16}>
          {/* Nome */}
          <View style={[styles.field, { borderBottomColor: colors.border }]}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Nome</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="es. Netflix"
              placeholderTextColor={colors.textSecondary}
              style={[styles.fieldInput, { color: colors.text }]}
            />
          </View>

          {/* Importo */}
          <View style={[styles.field, { borderBottomColor: colors.border }]}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Importo</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0,00"
              placeholderTextColor={colors.textSecondary}
              style={[styles.fieldInput, { color: colors.text }]}
              keyboardType="decimal-pad"
            />
          </View>

          {/* Ciclo fatturazione */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Ciclo</Text>
            <View style={styles.cycleSelector}>
              {cycleOptions.map(o => (
                <TouchableOpacity
                  key={o.key}
                  onPress={() => setCycle(o.key)}
                  style={[
                    styles.cycleBtn,
                    {
                      backgroundColor: cycle === o.key ? colors.accent + '33' : colors.surface,
                      borderColor: cycle === o.key ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={[
                    styles.cycleBtnText,
                    { color: cycle === o.key ? colors.accent : colors.textSecondary },
                  ]}>
                    {o.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </GlassCard>

        {/* Pulsante salva */}
        <TouchableOpacity
          onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.saveBtnText}>Aggiungi abbonamento</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  confirmBtn: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  popularScroll: { marginBottom: 20 },
  serviceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  serviceIcon: {
    width: 30, height: 30, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  serviceName: {
    fontSize: 13,
    fontWeight: '500',
  },
  formCard: { padding: 0, marginBottom: 20 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  fieldLabel: { fontSize: 15, width: 80 },
  fieldInput: { flex: 1, fontSize: 15, textAlign: 'right' },
  cycleSelector: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 'auto',
  },
  cycleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  cycleBtnText: { fontSize: 13, fontWeight: '500' },
  saveBtn: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveBtnText: { color: 'white', fontSize: 16, fontWeight: '600' },
});
