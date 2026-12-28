import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { signOut } from '../../lib/auth';
import { confirmAction, showError } from '../../lib/helpers';
import { useCompanySettings } from '../../hooks/useCompanySettings';
import { colors, fontSize, spacing } from '../../constants/theme';

const MODULES = [
  { icon: 'business-outline' as const, title: 'Company Profile', desc: 'Name, logo, contact, brand and currency', route: '/settings/company' },
  { icon: 'shield-checkmark-outline' as const, title: 'Security', desc: 'Change your admin password', route: '/settings/security' },
  { icon: 'cloud-download-outline' as const, title: 'Data Management', desc: 'Export records as CSV and backup guidance', route: '/settings/data' },
  { icon: 'time-outline' as const, title: 'Activity History', desc: 'Recent actions recorded in the app', route: '/settings/activity' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { settings } = useCompanySettings();

  async function handleLogout() {
    const ok = await confirmAction('Sign out?', 'You will need to sign in again to use the workspace.', 'Sign Out');
    if (!ok) return;
    const { error } = await signOut();
    if (error) {
      showError(error.message);
      return;
    }
    router.replace('/(auth)/login');
  }

  return (
    <Screen>
      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(settings?.company_name ?? 'S').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.companyName}>{settings?.company_name ?? 'SanwariyaStudio'}</Text>
            <Text style={styles.companySub}>{settings?.tagline ?? 'Administrator workspace'}</Text>
          </View>
        </View>
      </Card>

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

      <View style={styles.logoutWrap}>
        <Button title="Sign Out" variant="danger" onPress={handleLogout} />
      </View>

      <Text style={styles.version}>SanwariyaStudio v1.0.0 • com.sanwariyastudio.app</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileCard: { marginBottom: spacing.lg },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { color: colors.primaryText, fontSize: fontSize.xl, fontWeight: '800' },
  flex: { flex: 1 },
  companyName: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text },
  companySub: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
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
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  desc: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  logoutWrap: { marginTop: spacing.lg },
  version: { fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl },
});
