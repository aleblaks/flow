// ============================================================
// components/GlassCard.tsx
// Wrapper per l'effetto Liquid Glass.
//
// Logica di fallback:
//   iOS 26+ con Glass API → GlassView nativo (vero liquid glass)
//   iOS < 26 / Android  → BlurView + overlay semitrasparente
//
// Analogia: è come un vetro satinato. Su iOS 26 è il vero
// vetro Apple con i riflessi magici; su altri sistemi è
// un vetro smerigliato normale ma comunque bello.
// ============================================================

import React, { ReactNode } from 'react';
import { View, StyleSheet, Platform, ViewStyle, StyleProp } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, GlassContainer, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { useColorScheme } from 'react-native';

interface GlassCardProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;          // Intensità blur (0-100), usata sul fallback
  isInteractive?: boolean;     // Se true, il glass risponde al tocco (solo iOS 26)
  borderRadius?: number;
  glassStyle?: 'regular' | 'clear'; // Stile glass nativo
  tintColor?: string;          // Colore tint opzionale
}

export function GlassCard({
  children,
  style,
  intensity = 50,
  isInteractive = false,
  borderRadius = 16,
  glassStyle = 'regular',
  tintColor,
}: GlassCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // Controlla se il vero Liquid Glass è disponibile
  const canUseLiquidGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();

  // ---- Caso 1: iOS 26+ con API disponibile ----------------
  if (canUseLiquidGlass) {
    return (
      <GlassView
        style={[styles.base, { borderRadius }, style]}
        glassEffectStyle={glassStyle}
        isInteractive={isInteractive}
        tintColor={tintColor}
      >
        {children}
      </GlassView>
    );
  }

  // ---- Caso 2: iOS < 26 - BlurView nativo ----------------
  if (Platform.OS === 'ios') {
    return (
      <BlurView
        intensity={intensity}
        tint={isDark ? 'dark' : 'light'}
        style={[styles.base, { borderRadius, overflow: 'hidden' }, style]}
      >
        {/* Overlay per dare profondità */}
        <View style={[
          styles.overlay,
          { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)' }
        ]} />
        {children}
      </BlurView>
    );
  }

  // ---- Caso 3: Android - Overlay semplice ----------------
  return (
    <View style={[
      styles.base,
      { borderRadius },
      {
        backgroundColor: isDark
          ? 'rgba(28, 28, 30, 0.85)'
          : 'rgba(255, 255, 255, 0.85)',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
      },
      style,
    ]}>
      {children}
    </View>
  );
}

// ============================================================
// GlassTabBar - Versione specifica per la tab bar
// Usa GlassContainer per unire più elementi glass insieme
// ============================================================
interface GlassTabBarProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GlassTabBar({ children, style }: GlassTabBarProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const canUseLiquidGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();

  if (canUseLiquidGlass) {
    return (
      <GlassContainer style={[styles.tabBarBase, style]} spacing={8}>
        {children}
      </GlassContainer>
    );
  }

  if (Platform.OS === 'ios') {
    return (
      <BlurView
        intensity={80}
        tint={isDark ? 'dark' : 'light'}
        style={[styles.tabBarBase, { overflow: 'hidden' }, style]}
      >
        <View style={[
          StyleSheet.absoluteFill,
          { backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)' }
        ]} />
        {children}
      </BlurView>
    );
  }

  return (
    <View style={[
      styles.tabBarBase,
      {
        backgroundColor: isDark ? 'rgba(28, 28, 30, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        borderTopWidth: 0.5,
        borderTopColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
      },
      style,
    ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  tabBarBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: 8,
    paddingTop: 8,
    paddingHorizontal: 12,
  },
});
