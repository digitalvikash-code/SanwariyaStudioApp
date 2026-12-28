import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { colors, fontSize, spacing } from '../../constants/theme';

const MODULES = [
  { icon: 'document-outline' as const, title: 'Documents', desc: 'Upload and organise files and images', route: '/documents' },
  { icon: 'bulb-outline' as const, title: 'Notes & Ideas', desc: 'Private notes, pinned items and ideas', route: '/notes' },
];

export default function LibraryScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Text style={styles.intro}>Your files and notes, stored securely and searchable.</Text>
      {MODULES.map((m) => (
        <Card key={m.route} style={styles.card} onPress={() => router.push(m.route as never)}>
          <View style={styles.iconCircle}>
            <Ionicons name={m.icon} size={22} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.title}>{m.title}</Text>
            <Text style={styles.desc}>{m.desc}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.lg, lineHeight: 20 },
  card: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  flex: { flex: 1 },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  desc: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
});
