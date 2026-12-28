import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { colors, fontSize, spacing } from '../../constants/theme';

const MODULES = [
  { icon: 'folder-outline' as const, title: 'Projects', desc: 'Manage work, budgets, deadlines and publishing', route: '/projects' },
  { icon: 'people-outline' as const, title: 'Clients', desc: 'Client directory and contact details', route: '/clients' },
  { icon: 'pricetag-outline' as const, title: 'Services', desc: 'Services, pricing and public visibility', route: '/services' },
  { icon: 'id-card-outline' as const, title: 'Team', desc: 'Team members and roles', route: '/team' },
  { icon: 'checkmark-circle-outline' as const, title: 'Tasks', desc: 'To-dos, priorities and due dates', route: '/tasks' },
];

export default function WorkspaceScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Text style={styles.intro}>Everything about your work — projects, clients, services, team and tasks.</Text>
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
