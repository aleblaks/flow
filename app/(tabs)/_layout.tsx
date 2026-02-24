// ============================================================
// app/(tabs)/_layout.tsx
// Definisce la tab bar personalizzata dell'app.
//
// Struttura:
//   - Tab bar con Glass effect in basso
//   - Pulsante "+" in alto a destra (floating, come nelle note Apple)
//   - Icona cerca in alto a destra sopra il "+"
//
// Le tab sono: Transazioni | Rapporto | Abbonamenti
// ============================================================

import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Platform, useColorScheme, Dimensions,
} from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle,
  withSpring, withTiming, interpolate,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { GlassCard } from '../../components/GlassCard';
import { IconSymbol } from '../../components/IconSymbol';
import { Colors } from '../../constants/theme';
import { isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { GlassView } from 'expo-glass-effect';
import { BlurView } from 'expo-blur';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ============================================================
// CUSTOM TAB BAR COMPONENT
// Sostituisce la tab bar di default con una con glass effect
// ============================================================
function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const canUseLiquidGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();

  // Definisce le tab con le loro icone
  const tabs = [
    { name: 'index', label: 'Transazioni', icon: 'list.bullet', androidIcon: 'list' },
    { name: 'report', label: 'Rapporto', icon: 'chart.pie.fill', androidIcon: 'pie-chart' },
    { name: 'subscriptions', label: 'Abbonamenti', icon: 'repeat.circle.fill', androidIcon: 'autorenew' },
  ];

  // Contenuto della tab bar (comune a tutti i casi)
  const tabContent = tabs.map((tab, index) => {
    const isFocused = state.index === index;
    const accentColor = colors.accent;

    const handlePress = () => {
      // Feedback aptico al tocco (vibrazione leggera come nelle app native iOS)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      const event = navigation.emit({
        type: 'tabPress',
        target: state.routes[index].key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(state.routes[index].name);
      }
    };

    return (
      <TouchableOpacity
        key={tab.name}
        onPress={handlePress}
        style={styles.tabButton}
        activeOpacity={0.7}
      >
        {/* Sfondo pill animato per la tab attiva */}
        {isFocused && canUseLiquidGlass && (
          <GlassView
            style={styles.activePill}
            glassEffectStyle="regular"
            isInteractive
          />
        )}
        {isFocused && !canUseLiquidGlass && (
          <View style={[styles.activePill, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' }]} />
        )}

        <IconSymbol
          name={tab.icon}
          androidName={tab.androidIcon}
          size={22}
          color={isFocused ? accentColor : colors.textSecondary}
        />
        <Text style={[
          styles.tabLabel,
          { color: isFocused ? accentColor : colors.textSecondary },
        ]}>
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  });

  // ---- Rendering della tab bar con glass effect ----
  const tabBarStyle: any = [
    styles.tabBar,
    { paddingBottom: insets.bottom > 0 ? insets.bottom : 12 },
  ];

  if (canUseLiquidGlass) {
    return (
      <GlassView style={tabBarStyle} glassEffectStyle="regular">
        {tabContent}
      </GlassView>
    );
  }

  if (Platform.OS === 'ios') {
    return (
      <BlurView intensity={80} tint={isDark ? 'dark' : 'light'} style={[tabBarStyle, { overflow: 'hidden' }]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)' }]} />
        {tabContent}
      </BlurView>
    );
  }

  return (
    <View style={[
      tabBarStyle,
      { backgroundColor: isDark ? 'rgba(28, 28, 30, 0.98)' : 'rgba(255, 255, 255, 0.98)' },
    ]}>
      {tabContent}
    </View>
  );
}

// ============================================================
// FLOATING BUTTONS (cercа + aggiungi) - overlay sopra i tab
// Posizionati in alto a destra come nelle app native iOS
// ============================================================
function FloatingButtons() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const canUseLiquidGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();

  const scaleAdd = useSharedValue(1);
  const scaleSearch = useSharedValue(1);

  // Stile animato per il pulsante +
  const addAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAdd.value }],
  }));

  // Stile animato per il pulsante cerca
  const searchAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleSearch.value }],
  }));

  const handleAddPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scaleAdd.value = withSpring(0.9, {}, () => { scaleAdd.value = withSpring(1); });
    router.push('/modals/add-transaction');
  };

  const handleSearchPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scaleSearch.value = withSpring(0.9, {}, () => { scaleSearch.value = withSpring(1); });
    router.push('/modals/search');
  };

  // Pulsante con glass o con colore pieno
  const ButtonWrapper = ({ children, style, onPress, animated }: any) => (
    <Animated.View style={animated}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        {canUseLiquidGlass ? (
          <GlassView style={[styles.floatingBtn, style]} glassEffectStyle="regular" isInteractive>
            {children}
          </GlassView>
        ) : (
          <View style={[
            styles.floatingBtn,
            {
              backgroundColor: isDark ? 'rgba(44,44,46,0.9)' : 'rgba(255,255,255,0.9)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
            },
            style,
          ]}>
            {children}
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <View
      style={[styles.floatingContainer, { top: insets.top + 12 }]}
      pointerEvents="box-none" // Permette ai touch di passare attraverso
    >
      {/* Pulsante Cerca (sopra) */}
      <ButtonWrapper animated={searchAnimStyle} onPress={handleSearchPress}>
        <IconSymbol name="magnifyingglass" androidName="search" size={20} color={colors.text} />
      </ButtonWrapper>

      {/* Pulsante Aggiungi (sotto) */}
      <ButtonWrapper
        animated={addAnimStyle}
        onPress={handleAddPress}
        style={{ backgroundColor: canUseLiquidGlass ? undefined : colors.accent }}
      >
        <IconSymbol
          name="plus"
          androidName="add"
          size={22}
          color={canUseLiquidGlass ? colors.text : '#FFFFFF'}
        />
      </ButtonWrapper>
    </View>
  );
}

// ============================================================
// LAYOUT PRINCIPALE
// ============================================================
export default function TabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,  // Nessun header di default, lo gestiamo noi
        }}
      >
        {/* Tab 1: Lista transazioni */}
        <Tabs.Screen name="index" />
        
        {/* Tab 2: Grafici e statistiche */}
        <Tabs.Screen name="report" />
        
        {/* Tab 3: Abbonamenti */}
        <Tabs.Screen name="subscriptions" />
      </Tabs>

      {/* Bottoni flottanti sovrapposti a tutto */}
      <FloatingButtons />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 10,
    paddingHorizontal: 16,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    width: '80%',
    height: '100%',
    borderRadius: 12,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  floatingContainer: {
    position: 'absolute',
    right: 16,
    gap: 8,
    zIndex: 999,
  },
  floatingBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
