import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../../constants/theme';

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

interface Props {
  data: BarDatum[];
  height?: number;
  formatValue?: (v: number) => string;
}

/** Lightweight pure-React bar chart (no chart library needed). */
export function BarChart({ data, height = 140, formatValue }: Props) {
  const max = Math.max(...data.map((d) => d.value), 0);
  if (data.length === 0 || max === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>No data yet</Text>
      </View>
    );
  }
  return (
    <View>
      <View style={[styles.chart, { height }]}>
        {data.map((d, i) => {
          const pct = max > 0 ? d.value / max : 0;
          return (
            <View key={i} style={styles.column}>
              <Text style={styles.value}>{formatValue ? formatValue(d.value) : d.value}</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.bar,
                    { height: Math.max(4, pct * (height - 44)), backgroundColor: d.color ?? colors.primary },
                  ]}
                />
              </View>
              <Text style={styles.label} numberOfLines={1}>
                {d.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  barTrack: { flex: 1, justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
  bar: { width: '70%', borderRadius: 6, minHeight: 4 },
  value: { fontSize: fontSize.xs, fontWeight: '700', color: colors.text, marginBottom: 4 },
  label: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 6, textAlign: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: fontSize.sm, color: colors.textMuted },
});
