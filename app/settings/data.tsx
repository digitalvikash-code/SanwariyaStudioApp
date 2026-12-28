import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { formatDate } from '../../lib/format';
import { showError, showSuccess } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function DataManagementScreen() {
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<Record<string, number> | null>(null);

  async function loadStats() {
    setBusy(true);
    const [projects, clients, invoices, tasks, txns, notes, docs] = await Promise.all([
      supabase.from('projects').select('id', { head: true, count: 'exact' }),
      supabase.from('clients').select('id', { head: true, count: 'exact' }),
      supabase.from('invoices').select('id', { head: true, count: 'exact' }),
      supabase.from('tasks').select('id', { head: true, count: 'exact' }),
      supabase.from('transactions').select('id', { head: true, count: 'exact' }),
      supabase.from('notes').select('id', { head: true, count: 'exact' }),
      supabase.from('documents').select('id', { head: true, count: 'exact' }),
    ]);
    setStats({
      projects: projects.count ?? 0,
      clients: clients.count ?? 0,
      invoices: invoices.count ?? 0,
      tasks: tasks.count ?? 0,
      transactions: txns.count ?? 0,
      notes: notes.count ?? 0,
      documents: docs.count ?? 0,
    });
    setBusy(false);
  }

  async function exportAll() {
    setBusy(true);
    try {
      const FileSystem = await import('expo-file-system');
      const Sharing = await import('expo-sharing');
      const lines = [
        ['Type', 'ID', 'Name / Number', 'Date / Amount', 'Status'].join(','),
        ...(await exportTable('projects', ['id', 'name', 'status', 'created_at'])),
        ...(await exportTable('clients', ['id', 'name', 'email', 'phone', 'created_at'])),
        ...(await exportTable('invoices', ['id', 'invoice_number', 'total', 'status', 'issue_date'])),
        ...(await exportTable('tasks', ['id', 'title', 'status', 'due_date'])),
        ...(await exportTable('transactions', ['id', 'type', 'amount', 'category', 'date'])),
        ...(await exportTable('notes', ['id', 'title', 'category', 'created_at'])),
        ...(await exportTable('documents', ['id', 'name', 'kind', 'created_at'])),
      ].join('\n');

      const dest = `${FileSystem.documentDirectory}sanwariyastudio-export-${Date.now()}.csv`;
      await FileSystem.writeAsStringAsync(dest, lines);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(dest, { mimeType: 'text/csv', dialogTitle: 'SanwariyaStudio Export' });
      }
      await logActivity('Exported data', 'A CSV export of all records was generated.');
    } catch (e: unknown) {
      showError(e instanceof Error ? e.message : 'Export failed.');
    } finally {
      setBusy(false);
    }
  }

  async function exportTable(table: string, cols: string[]): Promise<string[]> {
    const { data, error } = await supabase.from(table).select(cols.join(','));
    if (error) return [];
    const rows = data as unknown as Record<string, unknown>[];
    return (rows ?? []).map((row) => cols.map((c) => String(row[c] ?? '')).join(','));
  }

  return (
    <Screen>
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Backup Guidance</Text>
        <Text style={styles.meta}>
          • All data is stored in your Supabase database and is automatically backed up by Supabase.
        </Text>
        <Text style={styles.meta}>• Use the Export button below to create a local CSV backup of your records.</Text>
        <Text style={styles.meta}>• To restore, import the CSV into Supabase via the Supabase Dashboard → Table → Import.</Text>
        <Text style={styles.meta}>• Private information (budgets, notes, contacts) is included in the CSV — keep the file secure.</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Export All Records</Text>
        <Button title="Export to CSV" onPress={exportAll} loading={busy} />
        <Text style={styles.meta}>Exports projects, clients, invoices, tasks, transactions, notes and documents as CSV.</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Current Data Counts</Text>
        {stats ? (
          <View style={styles.stats}>
            <Text style={styles.statRow}>Projects: {stats.projects}</Text>
            <Text style={styles.statRow}>Clients: {stats.clients}</Text>
            <Text style={styles.statRow}>Invoices: {stats.invoices}</Text>
            <Text style={styles.statRow}>Tasks: {stats.tasks}</Text>
            <Text style={styles.statRow}>Transactions: {stats.transactions}</Text>
            <Text style={styles.statRow}>Notes: {stats.notes}</Text>
            <Text style={styles.statRow}>Documents: {stats.documents}</Text>
          </View>
        ) : (
          <Button title="Load Counts" onPress={loadStats} loading={busy} />
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 21, marginBottom: 4 },
  stats: { marginTop: spacing.sm },
  statRow: { fontSize: fontSize.sm, color: colors.text, marginBottom: 4 },
});
