import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { BarChart } from '../../components/charts/BarChart';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { confirmAction, showError } from '../../lib/helpers';
import { formatCurrency, formatDate } from '../../lib/format';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Transaction } from '../../types';

export default function FinanceScreen() {
  const router = useRouter();
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [period, setPeriod] = useState('All Time');

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('transactions').select('*').order('date', { ascending: false });
    setTxns((data ?? []) as Transaction[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const filtered = useMemo(() => {
    const now = new Date();
    const q = query.trim().toLowerCase();
    return txns.filter((t) => {
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      if (q && !(t.category ?? '').toLowerCase().includes(q) && !(t.notes ?? '').toLowerCase().includes(q)) return false;
      const d = new Date(t.date);
      if (period === 'This Month' && (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear())) return false;
      if (period === 'Last 30 Days' && now.getTime() - d.getTime() > 30 * 86400000) return false;
      return true;
    });
  }, [txns, query, typeFilter, period]);

  const totals = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = filtered.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  // Last 6 months income vs expense for the chart (uses ALL transactions, not the filter).
  const monthly = useMemo(() => {
    const months: { label: string; income: number; expense: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      const income = txns
        .filter((t) => t.type === 'Income' && new Date(t.date).getMonth() === d.getMonth() && new Date(t.date).getFullYear() === d.getFullYear())
        .reduce((s, t) => s + Number(t.amount), 0);
      const expense = txns
        .filter((t) => t.type === 'Expense' && new Date(t.date).getMonth() === d.getMonth() && new Date(t.date).getFullYear() === d.getFullYear())
        .reduce((s, t) => s + Number(t.amount), 0);
      months.push({ label, income, expense });
    }
    return months;
  }, [txns]);

  async function handleDelete(txn: Transaction) {
    const ok = await confirmAction('Delete transaction?', 'This record will be permanently removed.', 'Delete');
    if (!ok) return;
    const { error } = await supabase.from('transactions').delete().eq('id', txn.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted transaction', `${txn.type} of ${formatCurrency(txn.amount)} was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading finance…" />;

  return (
    <Screen scroll={false} padded={false}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        onRefresh={load}
        refreshing={false}
        ListHeaderComponent={
          <View style={styles.pad}>
            <View style={styles.summaryRow}>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Income</Text>
                <Text style={[styles.summaryValue, styles.green]}>{formatCurrency(totals.income)}</Text>
              </Card>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Expenses</Text>
                <Text style={[styles.summaryValue, styles.red]}>{formatCurrency(totals.expense)}</Text>
              </Card>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Net Balance</Text>
                <Text style={styles.summaryValue}>{formatCurrency(totals.net)}</Text>
              </Card>
            </View>

            <Text style={styles.sectionTitle}>Income vs Expenses — Last 6 Months</Text>
            <Card style={styles.chartCard}>
              <BarChart
                data={monthly.map((m) => ({ label: m.label, value: m.income, color: colors.success }))}
                formatValue={(v) => formatCurrency(v)}
              />
              <Text style={styles.chartNote}>Green bars show monthly income. All figures come from your transactions.</Text>
            </Card>

            <SearchBar value={query} onChange={setQuery} placeholder="Search category or notes…" />
            <OptionPicker label="Type" options={['All', 'Income', 'Expense']} value={typeFilter} onChange={setTypeFilter} />
            <OptionPicker label="Period" options={['All Time', 'This Month', 'Last 30 Days']} value={period} onChange={setPeriod} />
            <Button title="+ Add Transaction" onPress={() => router.push('/finance/form')} />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="wallet-outline"
            title={txns.length === 0 ? 'No transactions yet' : 'No matching transactions'}
            message={txns.length === 0 ? 'Record your first income or expense to see financial summaries.' : 'Try a different filter.'}
            actionLabel={txns.length === 0 ? 'Add Transaction' : undefined}
            onAction={txns.length === 0 ? () => router.push('/finance/form') : undefined}
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flex}>
                <Text style={styles.title}>{item.category ?? item.type}</Text>
                <Text style={styles.meta}>
                  {formatDate(item.date)}
                  {item.payment_method ? ` • ${item.payment_method}` : ''}
                </Text>
                {item.notes ? <Text style={styles.meta} numberOfLines={2}>{item.notes}</Text> : null}
              </View>
              <View style={styles.right}>
                <Text style={[styles.amount, item.type === 'Income' ? styles.green : styles.red]}>
                  {item.type === 'Income' ? '+' : '−'}{formatCurrency(item.amount)}
                </Text>
                <Badge label={item.type} tone={item.type === 'Income' ? 'success' : 'error'} />
              </View>
            </View>
            <View style={styles.btnRow}>
              <View style={styles.btnFlex}>
                <Button title="Edit" variant="secondary" onPress={() => router.push(`/finance/form?id=${item.id}`)} />
              </View>
              <View style={styles.btnFlex}>
                <Button title="Delete" variant="ghost" onPress={() => handleDelete(item)} />
              </View>
            </View>
          </Card>
        )}
        contentContainerStyle={styles.list}
      />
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
  red: { color: colors.error },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginTop: spacing.md },
  chartCard: { marginBottom: spacing.sm },
  chartNote: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: spacing.sm },
  card: { marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  flex: { flex: 1 },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2, lineHeight: 20 },
  right: { alignItems: 'flex-end', gap: 4 },
  amount: { fontSize: fontSize.md, fontWeight: '800' },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btnFlex: { flex: 1 },
});
