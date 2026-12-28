import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { StatusBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { formatCurrency, formatDate } from '../../lib/format';
import { INVOICE_STATUSES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Invoice } from '../../types';

export default function InvoicesScreen() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('invoices')
      .select('*, clients(name)')
      .order('issue_date', { ascending: false });
    setInvoices((data ?? []) as Invoice[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesQuery =
        !q ||
        inv.invoice_number.toLowerCase().includes(q) ||
        (inv.client_name ?? '').toLowerCase().includes(q) ||
        (inv.clients?.name ?? '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [invoices, query, statusFilter]);

  const totals = useMemo(() => {
    const paid = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + Number(i.total), 0);
    const pending = invoices
      .filter((i) => i.status === 'Sent' || i.status === 'Overdue')
      .reduce((s, i) => s + Number(i.total), 0);
    return { paid, pending };
  }, [invoices]);

  if (loading) return <Loading message="Loading invoices…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <View style={styles.summaryRow}>
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Collected (Paid)</Text>
            <Text style={[styles.summaryValue, styles.green]}>{formatCurrency(totals.paid)}</Text>
          </Card>
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Pending</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totals.pending)}</Text>
          </Card>
        </View>
        <SearchBar value={query} onChange={setQuery} placeholder="Search invoice no. or client…" />
        <OptionPicker label="Status" options={['All', ...INVOICE_STATUSES]} value={statusFilter} onChange={setStatusFilter} />
        <Button title="+ New Invoice" onPress={() => router.push('/invoices/form')} />
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title={invoices.length === 0 ? 'No invoices yet' : 'No matching invoices'}
          message={invoices.length === 0 ? 'Create your first invoice with automatic totals and PDF export.' : 'Try a different search or filter.'}
          actionLabel={invoices.length === 0 ? 'Create Invoice' : undefined}
          onAction={invoices.length === 0 ? () => router.push('/invoices/form') : undefined}
        />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onRefresh={load}
          refreshing={false}
          renderItem={({ item }) => (
            <Card style={styles.card} onPress={() => router.push(`/invoices/${item.id}`)}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>#{item.invoice_number}</Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={styles.meta}>
                {item.client_name ?? item.clients?.name ?? 'No client'} • Issued {formatDate(item.issue_date)}
                {item.due_date ? ` • Due ${formatDate(item.due_date)}` : ''}
              </Text>
              <Text style={styles.total}>{formatCurrency(item.total)}</Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm },
  list: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  summaryRow: { flexDirection: 'row', gap: spacing.md },
  summaryCard: { flex: 1, padding: spacing.md },
  summaryLabel: { fontSize: fontSize.xs, color: colors.textSecondary },
  summaryValue: { fontSize: fontSize.md, fontWeight: '800', color: colors.text, marginTop: 2 },
  green: { color: colors.success },
  card: { marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  total: { fontSize: fontSize.lg, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
});
