// ============================================================
// components/IconSymbol.tsx
// Componente icona cross-platform:
//   - iOS: usa SF Symbols nativi (expo-symbols) → look nativo perfetto
//   - Android/Web: usa @expo/vector-icons (MaterialIcons) → fallback elegante
//
// Analogia: è come avere due traduttori per la stessa frase -
// uno che parla "iOS" e uno che parla "Android". Stessa icona,
// linguaggio diverso.
// ============================================================

import React from 'react';
import { Platform, StyleProp, TextStyle } from 'react-native';
import { SymbolView } from 'expo-symbols';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { OpaqueColorValue } from 'react-native';

interface IconSymbolProps {
  // Nome del SF Symbol (per iOS)
  name: string;
  // Nome del Material Icon (per Android/Web)
  androidName: string;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  // Tipo di rendering SF Symbol: 'monochrome' | 'hierarchical' | 'palette' | 'multicolor'
  symbolType?: 'monochrome' | 'hierarchical' | 'palette' | 'multicolor';
}

export function IconSymbol({
  name,
  androidName,
  size = 24,
  color,
  style,
  symbolType = 'hierarchical',
}: IconSymbolProps) {
  // Su iOS usiamo SF Symbols per un look completamente nativo
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
        name={name as any}
        style={[{ width: size, height: size }, style as any]}
        type={symbolType}
        tintColor={color as string}
        resizeMode="scaleAspectFit"
      />
    );
  }

  // Su Android/Web usiamo MaterialIcons
  return (
    <MaterialIcons
      name={androidName as any}
      size={size}
      color={color}
      style={style}
    />
  );
}
