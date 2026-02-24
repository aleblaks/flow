// ============================================================
// app/(tabs)/report.tsx
// Schermata statistiche e grafici.
//
// Mostra:
//   - Default: grafico a torta (spese per categoria)
//   - Switch: grafico a barre (giornaliero/settimanale)
//   - Switch: entrate vs spese nel tempo
//   - Lista categorie con barra progresso
//   - Selettore tipo: Spese | Entrate
// ============================================================

import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, G, Circle, Text as SvgText } from 'react-native-svg';
import { useTransactions } from '../../context/TransactionContext';
import { Colors, CATEGORY_COLORS } from '../../constants/theme';
import { formatCurrency } from '../../utils/currency';
import { GlassCard } from '../../components/GlassCard';
import { IconSymbol } from '../../components/IconSymbol';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_SIZE = SCREEN_WIDTH - 64; // Larghezza grafico con margini

// ============================================================
// UTILITY: calcola i punti del grafico a torta (donut)
// ============================================================
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function donutSlicePath(
  cx: number, cy: number,
  outerR: number, innerR: number,
  startAngle: number, endAngle: number
): string {
  // Evita archi di 360° esatti (causano bug nel path SVG)
  const end = endAngle === 360 ? 359.999 : endAngle;
  const largeArc = end - startAngle > 180 ? 1 : 0;
  
  const s = polarToCartesian(cx, cy, outerR, startAngle);
  const e = polarToCartesian(cx, cy, outerR, end);
  const si = polarToCartesian(cx, cy, innerR, startAngle);
  const ei = polarToCartesian(cx, cy, innerR, end);

  return [
    `M ${s.x} ${s.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${e.x} ${e.y}`,
    `L ${ei.x} ${ei.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${si.x} ${si.y}`,
    'Z',
  ].join(' ');
}

// ============================================================
// COMPONENTE: Grafico a torta (donut)
// ============================================================
function DonutChart() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const { stats, categories, currency } = useTransactions();
  const [selectedSlice, setSelectedSlice] = useState<string | null>(null);

  const size = CHART_SIZE;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.42;
  const innerR = size * 0.27;

  const total = stats.byCategory.reduce((s, c) => s + c.total, 0);

  // Calcola angoli per ogni fetta
  const slices = useMemo(() => {
    let currentAngle = 0;
    return stats.byCategory.map((item, i) => {
      const angle = (item.total / total) * 360;
      const slice = {
        ...item,
        startAngle: currentAngle,
        endAngle: currentAngle + angle,
        color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
        percentage: ((item.total / total) * 100).toFixed(1),
      };
      currentAngle += angle;
      return slice;
    });
  }, [stats.byCategory, total]);

  // Categoria selezionata o totale
  const selected = slices.find(s => s.category_id === selectedSlice);
  const centerText = selected
    ? formatCurrency(selected.total, currency)
    : formatCurrency(total, currency);
  const centerLabel = selected
    ? (categories.find(c => c.id === selected.category_id)?.name ?? selected.category_id)
    : 'Totale spese';

  if (total === 0) {
    return (
      <View style={[styles.emptyChart, { height: size }]}>
        <IconSymbol name="chart.pie.fill" androidName="pie-chart" size={48} color={colors.textSecondary} />
        <Text style={[styles.emptyChartText, { color: colors.textSecondary }]}>
          Nessuna spesa nel periodo
        </Text>
      </View>
    );
  }

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size}>
        {slices.map((slice) => (
          <Path
            key={slice.category_id}
            d={donutSlicePath(cx, cy, outerR, innerR, slice.startAngle, slice.endAngle)}
            fill={slice.color}
            opacity={selectedSlice === null || selectedSlice === slice.category_id ? 1 : 0.4}
            onPress={() => setSelectedSlice(
              selectedSlice === slice.category_id ? null : slice.category_id
            )}
          />
        ))}
        {/* Percentuali sui segmenti grandi */}
        {slices.filter(s => parseFloat(s.percentage) > 6).map((slice) => {
          const mid = (slice.startAngle + slice.endAngle) / 2;
          const labelR = (outerR + innerR) / 2;
          const pos = polarToCartesian(cx, cy, labelR, mid);
          return (
            <SvgText
              key={`label-${slice.category_id}`}
              x={pos.x} y={pos.y}
              fill="white"
              fontSize={12}
              fontWeight="600"
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {slice.percentage}%
            </SvgText>
          );
        })}
      </Svg>

      {/* Testo centrale */}
      <View style={[styles.donutCenter, { width: innerR * 2, height: innerR * 2 }]}>
        <Text style={[styles.donutValue, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {centerText}
        </Text>
        <Text style={[styles.donutLabel, { color: colors.textSecondary }]}>{centerLabel}</Text>
      </View>
    </View>
  );
}

// ============================================================
// COMPONENTE: Grafico a barre (spese giornaliere)
// ============================================================
function BarChart() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const { stats, currency } = useTransactions();

  const data = stats.daily.slice(-14); // Ultimi 14 giorni
  if (data.length === 0) return null;

  const maxVal = Math.max(...data.map(d => Math.max(d.income, d.expense)), 1);
  const barWidth = (SCREEN_WIDTH - 80) / (data.length * 2 + data.length - 1);
  const chartHeight = 120;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartHeight + 24, paddingHorizontal: 8 }}>
        {data.map((d, i) => {
          const incH = (d.income / maxVal) * chartHeight;
          const expH = (d.expense / maxVal) * chartHeight;
          const day = d.day.slice(8); // Solo il giorno (DD)
          return (
            <View key={d.day} style={{ alignItems: 'center', marginHorizontal: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
                {/* Barra entrate */}
                <View style={{ width: barWidth, height: incH, backgroundColor: colors.income + 'CC', borderRadius: 3 }} />
                {/* Barra spese */}
                <View style={{ width: barWidth, height: expH, backgroundColor: colors.expense + 'CC', borderRadius: 3 }} />
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 10, marginTop: 4 }}>{day}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ============================================================
// COMPONENTE: Lista categorie con barra progresso
// ============================================================
function CategoryList() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const { stats, categories, currency } = useTransactions();

  const total = stats.byCategory.reduce((s, c) => s + c.total, 0);

  return (
    <View style={{ gap: 12 }}>
      {stats.byCategory.map((item, i) => {
        const cat = categories.find(c => c.id === item.category_id);
        const color = CATEGORY_COLORS[i % CATEGORY_COLORS.length];
        const pct = total > 0 ? item.total / total : 0;

        return (
          <View key={item.category_id} style={styles.categoryRow}>
            {/* Icona */}
            <View style={[styles.catIcon, { backgroundColor: color + '22' }]}>
              <IconSymbol
                name={cat?.icon ?? 'questionmark.circle.fill'}
                androidName={cat?.androidIcon ?? 'help'}
                size={18}
                color={color}
              />
            </View>

            {/* Nome + barra */}
            <View style={{ flex: 1 }}>
              <View style={styles.catMeta}>
                <Text style={[styles.catName, { color: colors.text }]}>
                  {cat?.name ?? item.category_id}
                </Text>
                <Text style={[styles.catAmount, { color: colors.text }]}>
                  {formatCurrency(item.total, currency)}
                </Text>
              </View>
              {/* Barra progresso */}
              <View style={[styles.progressBg, { backgroundColor: colors.border }]}>
                <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ============================================================
// SCHERMATA PRINCIPALE REPORT
// ============================================================

// Tipi di grafico disponibili
type ChartType = 'donut' | 'bars';

export default function ReportScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { stats, currency, period, setPeriod } = useTransactions();

  const [chartType, setChartType] = useState<ChartType>('donut');

  const periods: Array<{ key: 'month' | '3months' | 'year' | 'all'; label: string }> = [
    { key: 'month', label: 'Mese' },
    { key: '3months', label: '3 mesi' },
    { key: 'year', label: 'Anno' },
    { key: 'all', label: 'Tutto' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 80, paddingTop: insets.top + 60 }}
    >
      <Text style={[styles.screenTitle, { color: colors.text }]}>Rapporto</Text>

      {/* Selettore periodo + tipo grafico */}
      <GlassCard style={styles.controlsCard} borderRadius={16}>
        {/* Switcher torta/barre */}
        <View style={styles.chartTypeRow}>
          <TouchableOpacity
            onPress={() => setChartType('donut')}
            style={[styles.chartTypeBtn, chartType === 'donut' && { backgroundColor: colors.accent + '33' }]}
          >
            <IconSymbol name="chart.pie.fill" androidName="pie-chart" size={18}
              color={chartType === 'donut' ? colors.accent : colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setChartType('bars')}
            style={[styles.chartTypeBtn, chartType === 'bars' && { backgroundColor: colors.accent + '33' }]}
          >
            <IconSymbol name="chart.bar.fill" androidName="bar-chart" size={18}
              color={chartType === 'bars' ? colors.accent : colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.periodRow}>
            {periods.map(p => (
              <TouchableOpacity
                key={p.key}
                onPress={() => setPeriod(p.key)}
                style={[styles.periodBtn, period === p.key && { backgroundColor: colors.accent + '33' }]}
              >
                <Text style={[styles.periodLabel, { color: period === p.key ? colors.accent : colors.textSecondary }]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </GlassCard>

      {/* Grafico principale */}
      <GlassCard style={styles.chartCard} borderRadius={20}>
        {chartType === 'donut' ? <DonutChart /> : <BarChart />}
        
        {/* Legenda barre */}
        {chartType === 'bars' && (
          <View style={styles.barLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>Entrate</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>Spese</Text>
            </View>
          </View>
        )}
      </GlassCard>

      {/* Riepilogo numerico */}
      <View style={styles.totalsRow}>
        <GlassCard style={[styles.totalCard, { flex: 1 }]} borderRadius={16}>
          <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Spese</Text>
          <Text style={[styles.totalValue, { color: colors.expense }]}>
            {formatCurrency(stats.totalExpense, currency)}
          </Text>
        </GlassCard>
        <GlassCard style={[styles.totalCard, { flex: 1 }]} borderRadius={16}>
          <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Entrate</Text>
          <Text style={[styles.totalValue, { color: colors.income }]}>
            {formatCurrency(stats.totalIncome, currency)}
          </Text>
        </GlassCard>
      </View>

      {/* Lista categorie */}
      {stats.byCategory.length > 0 && (
        <GlassCard style={styles.catCard} borderRadius={20}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Per categoria</Text>
          <CategoryList />
        </GlassCard>
      )}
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
  controlsCard: {
    marginHorizontal: 16,
    padding: 12,
    marginBottom: 12,
  },
  chartTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chartTypeBtn: {
    padding: 8,
    borderRadius: 10,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 'auto',
  },
  periodBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  periodLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  chartCard: {
    marginHorizontal: 16,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  totalsRow: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  totalCard: {
    padding: 16,
  },
  totalLabel: {
    fontSize: 13,
    marginBottom: 4,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  catCard: {
    marginHorizontal: 16,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 14,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  catName: {
    fontSize: 14,
    fontWeight: '500',
  },
  catAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressBg: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  donutCenter: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -(SCREEN_WIDTH - 64) * 0.27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutValue: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  donutLabel: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  emptyChart: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyChartText: {
    fontSize: 14,
  },
  barLegend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingLeft: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
  },
});
