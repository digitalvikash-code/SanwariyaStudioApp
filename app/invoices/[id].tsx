import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Loading';
import { EmptyState } from '../../components/ui/EmptyState';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { formatCurrency, formatDate } from '../../lib/format';
import { confirmAction, showError } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Invoice } from '../../types';

export default function InvoiceDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('invoices')
      .select('*, invoice_items(*), clients(name)')
      .eq('id', id)
      .maybeSingle();
    setInvoice((data as Invoice) ?? null);
    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleDelete() {
    if (!invoice) return;
    const ok = await confirmAction('Delete invoice?', `Invoice #${invoice.invoice_number} will be permanently deleted.`, 'Delete');
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.from('invoices').delete().eq('id', invoice.id);
    setBusy(false);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted invoice', `Invoice #${invoice.invoice_number} was deleted.`);
    router.back();
  }

  async function handleExportPdf() {
    if (!invoice) return;
    setBusy(true);
    try {
      const Print = await import('expo-print');
      const Sharing = await import('expo-sharing');
      const FileSystem = await import('expo-file-system');

      const items = invoice.invoice_items ?? [];
      const rows = items
        .map(
          (it) =>
            `<tr><td>${escapeHtml(it.description)}</td><td>${it.quantity}</td><td>${formatCurrency(it.rate)}</td><td>${formatCurrency(it.amount)}</td></tr>`
        )
        .join('');

      const html = `
        <html><body style="font-family: Arial, sans-serif; color: #17191F; padding: 24px;">
          <h1 style="font-size: 22px;">Invoice #${escapeHtml(invoice.invoice_number)}</h1>
          <p>Status: ${escapeHtml(invoice.status)}<br/>
          Issued: ${formatDate(invoice.issue_date)}${invoice.due_date ? `<br/>Due: ${formatDate(invoice.due_date)}` : ''}<br/>
          Billed to: ${escapeHtml(invoice.client_name ?? invoice.clients?.name ?? '—')}${invoice.client_email ? `<br/>${escapeHtml(invoice.client_email)}` : ''}</p>
          <table border="1" cellspacing="0" cellpadding="6" style="border-collapse: collapse; width: 100%; margin-top: 16px;">
            <tr style="background:#F5F6F8;"><th align="left">Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
            ${rows}
          </table>
          <p style="text-align:right; margin-top:16px;">
            Subtotal: ${formatCurrency(invoice.subtotal)}<br/>
            Tax (${invoice.tax_percent}%): ${formatCurrency((invoice.subtotal * invoice.tax_percent) / 100)}<br/>
            Discount: −${formatCurrency(invoice.discount)}<br/>
            <strong>Total: ${formatCurrency(invoice.total)}</strong>
          </p>
          ${invoice.notes ? `<p style="margin-top:16px;">${escapeHtml(invoice.notes)}</p>` : ''}
        </body></html>`;

      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const fileName = `invoice-${invoice.invoice_number}.pdf`;
      const dest = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.copyAsync({ from: uri, to: dest });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(dest, { mimeType: 'application/pdf', dialogTitle: `Share invoice #${invoice.invoice_number}` });
      }
      await logActivity('Exported invoice PDF', `Invoice #${invoice.invoice_number} PDF was exported.`);
    } catch (e) {
      showError(e instanceof Error ? e.message : 'PDF export failed.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading message="Loading invoice…" />;
  if (!invoice) {
    return (
      <Screen>
        <EmptyState icon="receipt-outline" title="Invoice not found" message="It may have been deleted." />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.headerRow}>
        <Text style={styles.title}>#{invoice.invoice_number}</Text>
        <StatusBadge status={invoice.status} />
      </View>
      <Text style={styles.meta}>
        Issued {formatDate(invoice.issue_date)}
        {invoice.due_date ? ` • Due ${formatDate(invoice.due_date)}` : ''}
      </Text>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Billed To</Text>
        <Text style={styles.value}>{invoice.client_name ?? invoice.clients?.name ?? '—'}</Text>
        {invoice.client_email ? <Text style={styles.meta}>{invoice.client_email}</Text> : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Items</Text>
        {(invoice.invoice_items ?? []).map((it) => (
          <View key={it.id} style={styles.itemRow}>
            <View style={styles.flex}>
              <Text style={styles.value}>{it.description}</Text>
              <Text style={styles.meta}>{it.quantity} × {formatCurrency(it.rate)}</Text>
            </View>
            <Text style={styles.value}>{formatCurrency(it.amount)}</Text>
          </View>
        ))}
        <View style={styles.totals}>
          <Text style={styles.meta}>Subtotal: {formatCurrency(invoice.subtotal)}</Text>
          <Text style={styles.meta}>Tax ({invoice.tax_percent}%): {formatCurrency((invoice.subtotal * invoice.tax_percent) / 100)}</Text>
          <Text style={styles.meta}>Discount: −{formatCurrency(invoice.discount)}</Text>
          <Text style={styles.grandTotal}>Total: {formatCurrency(invoice.total)}</Text>
        </View>
        {invoice.notes ? <Text style={styles.meta}>Notes: {invoice.notes}</Text> : null}
      </Card>

      <View style={styles.btnRow}>
        <View style={styles.btnFlex}>
          <Button title="Export PDF" onPress={handleExportPdf} loading={busy} />
        </View>
        <View style={styles.btnFlex}>
          <Button title="Edit" variant="secondary" onPress={() => router.push(`/invoices/form?id=${invoice.id}`)} />
        </View>
      </View>
      <View style={styles.btnRow}>
        <View style={styles.btnFlex}>
          <Button title="Delete" variant="danger" onPress={handleDelete} loading={busy} />
        </View>
      </View>
    </Screen>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4, lineHeight: 20 },
  section: { marginTop: spacing.lg },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  value: { fontSize: fontSize.md, color: colors.text },
  flex: { flex: 1 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  totals: { marginTop: spacing.md, alignItems: 'flex-end' },
  grandTotal: { fontSize: fontSize.lg, fontWeight: '800', color: colors.text, marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  btnFlex: { flex: 1 },
});
