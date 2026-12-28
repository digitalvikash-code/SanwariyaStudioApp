import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Card } from '../../components/ui/Card';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { formatCurrency, formatDate, relativeTime } from '../../lib/format';
import { useCompanySettings } from '../../hooks/useCompanySettings';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { ActivityLog, Project } from '../../types';

interface Stats {
  totalProjects: number;
  activeProjects: number;
  totalClients: number;
  pendingTasks: number;
  totalIncome: number;
  totalExpenses: number;
  newEnquiries: number;
  overdueInvoices: number;
}

export default function DashboardScreen() {
  const router = useRouter();
  const { settings } = useCompanySettings();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [projects, clients, tasks, txns, enquiries, invoices, logs] = await Promise.all([
      supabase.from('projects').select('id,status,created_at,name,deadline').order('created_at', { ascending: false }),
      supabase.from('clients').select('id'),
      supabase.from('tasks').select('id,status,due_date'),
      supabase.from('transactions').select('type,amount'),
      supabase.from('enquiries').select('id').eq('status', 'New'),
      supabase.from('invoices').select('id,status,due_date'),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(5),
    ]);

    const p = projects.data ?? [];
    const t = tasks.data ?? [];
    const tx = txns.data ?? [];
    const inv = invoices.data ?? [];
    const today = new Date().toISOString().slice(0, 10);

    setStats({
      totalProjects: p.length,
      activeProjects: p.filter((x) => x.status === 'In Progress').length,
      totalClients: clients.data?.length ?? 0,
      pendingTasks: t.filter((x) => x.status !== 'Completed').length,
      totalIncome: tx.filter((x) => x.type === 'Income').reduce((s, x) => s + Number(x.amount), 0),
      totalExpenses: tx.filter((x) => x.type === 'Expense').reduce((s, x) => s + Number(x.amount), 0),
      newEnquiries: enquiries.data?.length ?? 0,
      overdueInvoices: inv.filter((x) => x.status === 'Overdue' || (x.status === 'Sent' && x.due_date && x.due_date < today)).length,
    });
    setRecentProjects(p.slice(0, 4) as Project[]);
    setActivity((logs.data ?? []) as ActivityLog[]);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (loading) return <Loading message="Loading your dashboard…" />;

  const companyName = settings?.company_name ?? 'SanwariyaStudio';
  const net = (stats?.totalIncome ?? 0) - (stats?.totalExpenses ?? 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scrollWrap}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
          <Text style={styles.welcome}>Welcome back</Text>
          <Text style={styles.company}>{companyName}</Text>

          <View style={styles.grid}>
            <StatCard label="Total Projects" value={String(stats?.totalProjects ?? 0)} onPress={() => router.push('/projects')} />
            <StatCard label="Active Projects" value={String(stats?.activeProjects ?? 0)} onPress={() => router.push('/projects')} />
            <StatCard label="Total Clients" value={String(stats?.totalClients ?? 0)} onPress={() => router.push('/clients')} />
            <StatCard label="Pending Tasks" value={String(stats?.pendingTasks ?? 0)} onPress={() => router.push('/tasks')} />
          </View>

          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Financial Summary</Text>
            <View style={styles.financeRow}>
              <View>
                <Text style={styles.financeLabel}>Income</Text>
                <Text style={[styles.financeValue, styles.green]}>{formatCurrency(stats?.totalIncome)}</Text>
              </View>
              <View>
                <Text style={styles.financeLabel}>Expenses</Text>
                <Text style={[styles.financeValue, styles.red]}>{formatCurrency(stats?.totalExpenses)}</Text>
              </View>
              <View>
                <Text style={styles.financeLabel}>Net Balance</Text>
                <Text style={styles.financeValue}>{formatCurrency(net)}</Text>
              </View>
            </View>
            <Button title="Open Finance" variant="secondary" onPress={() => router.push('/finance')} />
          </Card>

          {(stats?.newEnquiries ?? 0) > 0 || (stats?.overdueInvoices ?? 0) > 0 ? (
            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Reminders</Text>
              {(stats?.newEnquiries ?? 0) > 0 ? (
                <Text style={styles.reminder}>• {stats?.newEnquiries} new enquir{stats?.newEnquiries === 1 ? 'y' : 'ies'} waiting for a reply</Text>
              ) : null}
              {(stats?.overdueInvoices ?? 0) > 0 ? (
                <Text style={styles.reminder}>• {stats?.overdueInvoices} invoice(s) overdue</Text>
              ) : null}
            </Card>
          ) : null}

          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickGrid}>
            <QuickAction label="+ Project" onPress={() => router.push('/projects/form')} />
            <QuickAction label="+ Client" onPress={() => router.push('/clients/form')} />
            <QuickAction label="+ Task" onPress={() => router.push('/tasks/form')} />
            <QuickAction label="+ Invoice" onPress={() => router.push('/invoices/form')} />
            <QuickAction label="+ Note" onPress={() => router.push('/notes/form')} />
            <QuickAction label="Portfolio" onPress={() => router.push('/portfolio')} />
          </View>

          <Text style={styles.sectionTitle}>Recent Projects</Text>
          {recentProjects.length === 0 ? (
            <Text style={styles.empty}>No projects yet. Create your first project to get started.</Text>
          ) : (
            recentProjects.map((p) => (
              <Card key={p.id} style={styles.rowCard} onPress={() => router.push(`/projects/${p.id}`)}>
                <View style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.rowSub}>
                      {p.status}
                      {p.deadline ? ` • Due ${formatDate(p.deadline)}` : ''}
                    </Text>
                  </View>
                </View>
              </Card>
            ))
          )}

          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {activity.length === 0 ? (
            <Text style={styles.empty}>No activity recorded yet.</Text>
          ) : (
            activity.map((a) => (
              <View key={a.id} style={styles.activityRow}>
                <Text style={styles.activityText} numberOfLines={2}>
                  {a.details ?? a.action}
                </Text>
                <Text style={styles.activityTime}>{relativeTime(a.created_at)}</Text>
              </View>
            ))
          )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Card style={styles.statCard} onPress={onPress}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

function QuickAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Card style={styles.quickCard} onPress={onPress}>
      <Text style={styles.quickLabel}>{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scrollWrap: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  welcome: { fontSize: fontSize.sm, color: colors.textSecondary },
  company: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text, marginBottom: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.lg },
  statCard: { flexBasis: '47%', flexGrow: 1, padding: spacing.md },
  statValue: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginBottom: spacing.md, marginTop: spacing.sm },
  financeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md },
  financeLabel: { fontSize: fontSize.xs, color: colors.textSecondary },
  financeValue: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginTop: 2 },
  green: { color: colors.success },
  red: { color: colors.error },
  reminder: { fontSize: fontSize.sm, color: colors.warning, marginBottom: spacing.xs },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.md },
  quickCard: { flexBasis: '30%', flexGrow: 1, alignItems: 'center', padding: spacing.md },
  quickLabel: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text },
  rowCard: { marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  rowTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  rowSub: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  empty: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.md },
  activityRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  activityText: { flex: 1, fontSize: fontSize.sm, color: colors.text, paddingRight: spacing.md },
  activityTime: { fontSize: fontSize.xs, color: colors.textMuted },
});
