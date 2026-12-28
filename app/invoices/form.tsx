import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { parseAmount, required, todayISO } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { formatCurrency } from '../../lib/format';
import { INVOICE_STATUSES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Client, InvoiceItem } from '../../types';

interface ItemDraft {
  key: string;
  description: string;
  quantity: string;
  rate: string;
}

let keyCounter = 0;
const newItem = (): ItemDraft => ({ key: `item-${++keyCounter}`, description: '', quantity: '1', rate: '' });

export default function InvoiceFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [clientId, setClientId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState('');
  const [taxPercent, setTaxPercent] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [status, setStatus] = useState<string>('Draft');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<ItemDraft[]>([newItem()]);

  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: clientData } = await supabase.from('clients').select('*').order('name');
      setClients((clientData ?? []) as Client[]);
      if (id) {
        const { data } = await supabase
          .from('invoices')
          .select('*, invoice_items(*)')
          .eq('id', id)
          .maybeSingle();
        if (data) {
          setInvoiceNumber(data.invoice_number);
          setClientId(data.client_id);
          setClientName(data.client_name ?? '');
          setClientEmail(data.client_email ?? '');
          setIssueDate(data.issue_date);
          setDueDate(data.due_date ?? '');
          setTaxPercent(String(data.tax_percent ?? 0));
          setDiscount(String(data.discount ?? 0));
          setStatus(data.status);
          setNotes(data.notes ?? '');
          const savedItems = (data.invoice_items ?? []) as InvoiceItem[];
          if (savedItems.length > 0) {
            setItems(
              savedItems.map((it) => ({
                key: it.id,
                description: it.description,
                quantity: String(it.quantity),
                rate: String(it.rate),
              }))
            );
          }
        }
        setLoading(false);
      } else {
        // Suggest the next invoice number based on the count of existing invoices.
        const { count } = await supabase.from('invoices').select('id', { count: 'exact', head: true });
        setInvoiceNumber(`INV-${String((count ?? 0) + 1).padStart(4, '0')}`);
      }
    })();
  }, [id]);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, it) => {
      const qty = parseAmount(it.quantity) ?? 0;
      const rate = parseAmount(it.rate) ?? 0;
      return sum + qty * rate;
    }, 0);
    const tax = (subtotal * (parseAmount(taxPercent) ?? 0)) / 100;
    const disc = parseAmount(discount) ?? 0;
    return { subtotal, tax, total: Math.max(0, subtotal + tax - disc) };
  }, [items, taxPercent, discount]);

  function updateItem(key: string, field: keyof ItemDraft, value: string) {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, [field]: value } : it)));
  }

  function removeItem(key: string) {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((it) => it.key !== key)));
  }

  async function handleSave() {
    setError(null);
    const numErr = required(invoiceNumber, 'Invoice number');
    const dateErr = required(issueDate, 'Issue date');
    if (numErr || dateErr) {
      setError(numErr ?? dateErr);
      return;
    }
    const validItems = items.filter((it) => it.description.trim());
    if (validItems.length === 0) {
      setError('Add at least one item with a description.');
      return;
    }
    for (const it of validItems) {
      const qty = parseAmount(it.quantity);
      const rate = parseAmount(it.rate);
      if (qty === null || qty <= 0 || rate === null || rate < 0) {
        setError('Each item needs a valid quantity and rate.');
        return;
      }
    }

    const payload = {
      invoice_number: invoiceNumber.trim(),
      client_id: clientId,
      client_name: clientName.trim() || null,
      client_email: clientEmail.trim() || null,
      issue_date: issueDate,
      due_date: dueDate.trim() || null,
      subtotal: totals.subtotal,
      tax_percent: parseAmount(taxPercent) ?? 0,
      discount: parseAmount(discount) ?? 0,
      total: totals.total,
      status,
      notes: notes.trim() || null,
    };

    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('invoices').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      // Replace items: delete then re-insert.
      await supabase.from('invoice_items').delete().eq('invoice_id', id);
      const { error: itemsErr } = await supabase.from('invoice_items').insert(
        validItems.map((it) => ({
          invoice_id: id,
          description: it.description.trim(),
          quantity: parseAmount(it.quantity) ?? 0,
          rate: parseAmount(it.rate) ?? 0,
          amount: (parseAmount(it.quantity) ?? 0) * (parseAmount(it.rate) ?? 0),
        }))
      );
      if (itemsErr) {
        setSaving(false);
        showError(itemsErr.message);
        return;
      }
      await logActivity('Updated invoice', `Invoice #${invoiceNumber.trim()} was updated.`);
      showSuccess('Invoice updated.');
    } else {
      const { data, error: err } = await supabase.from('invoices').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      const { error: itemsErr } = await supabase.from('invoice_items').insert(
        validItems.map((it) => ({
          invoice_id: data.id,
          description: it.description.trim(),
          quantity: parseAmount(it.quantity) ?? 0,
          rate: parseAmount(it.rate) ?? 0,
          amount: (parseAmount(it.quantity) ?? 0) * (parseAmount(it.rate) ?? 0),
        }))
      );
      if (itemsErr) {
        setSaving(false);
        showError(itemsErr.message);
        return;
      }
      await logActivity('Created invoice', `Invoice #${invoiceNumber.trim()} was created.`);
      showSuccess('Invoice created. It is not sent anywhere automatically.');
      setSaving(false);
      router.replace(`/invoices/${data.id}`);
      return;
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading invoice…" />;

  return (
    <Screen>
      <TextField label="Invoice Number *" value={invoiceNumber} onChangeText={setInvoiceNumber} placeholder="INV-0001" />
      <Text style={styles.label}>Client (optional)</Text>
      <View style={styles.chips}>
        <Chip label="None" selected={clientId === null} onPress={() => setClientId(null)} />
        {clients.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            selected={clientId === c.id}
            onPress={() => {
              setClientId(c.id);
              setClientName(c.name);
              setClientEmail(c.email ?? '');
            }}
          />
        ))}
      </View>
      <TextField label="Client Name" value={clientName} onChangeText={setClientName} placeholder="Billed to" />
      <TextField label="Client Email" value={clientEmail} onChangeText={setClientEmail} placeholder="client@example.com" keyboardType="email-address" autoCapitalize="none" />
      <TextField label="Issue Date (YYYY-MM-DD) *" value={issueDate} onChangeText={setIssueDate} placeholder="2026-01-15" />
      <TextField label="Due Date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="2026-01-30" />

      <Text style={styles.sectionTitle}>Items</Text>
      {items.map((it, idx) => (
        <View key={it.key} style={styles.itemCard}>
          <Text style={styles.itemTitle}>Item {idx + 1}</Text>
          <TextField label="Description" value={it.description} onChangeText={(v) => updateItem(it.key, 'description', v)} placeholder="e.g. Logo design service" />
          <View style={styles.row}>
            <View style={styles.half}>
              <TextField label="Quantity" value={it.quantity} onChangeText={(v) => updateItem(it.key, 'quantity', v)} keyboardType="decimal-pad" />
            </View>
            <View style={styles.half}>
              <TextField label="Rate" value={it.rate} onChangeText={(v) => updateItem(it.key, 'rate', v)} keyboardType="decimal-pad" />
            </View>
          </View>
          <Button title="Remove Item" variant="ghost" onPress={() => removeItem(it.key)} />
        </View>
      ))}
      <Button title="+ Add Item" variant="secondary" onPress={() => setItems((prev) => [...prev, newItem()])} />

      <View style={styles.row}>
        <View style={styles.half}>
          <TextField label="Tax %" value={taxPercent} onChangeText={setTaxPercent} keyboardType="decimal-pad" />
        </View>
        <View style={styles.half}>
          <TextField label="Discount" value={discount} onChangeText={setDiscount} keyboardType="decimal-pad" />
        </View>
      </View>

      <View style={styles.totalsBox}>
        <Text style={styles.totalRow}>Subtotal: {formatCurrency(totals.subtotal)}</Text>
        <Text style={styles.totalRow}>Tax: {formatCurrency(totals.tax)}</Text>
        <Text style={styles.totalRow}>Discount: −{formatCurrency(parseAmount(discount) ?? 0)}</Text>
        <Text style={styles.grandTotal}>Total: {formatCurrency(totals.total)}</Text>
      </View>

      <OptionPicker label="Status" options={INVOICE_STATUSES} value={status} onChange={setStatus} />
      <TextField label="Notes" value={notes} onChangeText={setNotes} placeholder="Payment instructions, thank-you note…" multiline />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Create Invoice'} onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <View style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]} onPress={onPress}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: fontSize.sm, color: colors.textSecondary, fontWeight: '600' },
  chipTextSelected: { color: colors.primaryText },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm },
  itemCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  itemTitle: { fontSize: fontSize.sm, fontWeight: '700', color: colors.textSecondary, marginBottom: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  totalsBox: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  totalRow: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: 4 },
  grandTotal: { fontSize: fontSize.lg, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
