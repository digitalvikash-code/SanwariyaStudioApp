import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'accent';

const toneStyles: Record<BadgeTone, { bg: string; fg: string }> = {
  neutral: { bg: '#EEF0F4', fg: colors.textSecondary },
  success: { bg: colors.successBg, fg: colors.success },
  warning: { bg: colors.warningBg, fg: colors.warning },
  error: { bg: colors.errorBg, fg: colors.error },
  info: { bg: colors.infoBg, fg: colors.info },
  accent: { bg: '#E8ECFD', fg: colors.accent },
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const t = toneStyles[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.text, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

/** Map common status strings to badge tones. */
export function statusTone(status: string): BadgeTone {
  switch (status) {
    case 'Completed':
    case 'Paid':
    case 'Resolved':
    case 'Active':
      return 'success';
    case 'In Progress':
    case 'Sent':
    case 'Contacted':
      return 'info';
    case 'On Hold':
    case 'Overdue':
    case 'New':
      return 'warning';
    case 'Cancelled':
      return 'error';
    case 'High':
      return 'error';
    case 'Medium':
      return 'warning';
    case 'Low':
      return 'neutral';
    case 'Draft':
    case 'To Do':
    case 'Planning':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge label={status} tone={statusTone(status)} />;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  text: { fontSize: fontSize.xs, fontWeight: '700' },
});
