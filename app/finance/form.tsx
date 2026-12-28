import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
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
import { PAYMENT_METHODS, TRANSACTION_TYPES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function TransactionFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [type, setType] = useState<string>('Income');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<string>('Bank Transfer');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('transactions').select('*').eq('id', id).maybeSingle();
      if (data) {
        setType(data.type);
        setAmount(String(data.amount));
        setCategory(data.category ?? '');
        setDate(data.date);
        setPaymentMethod(data.payment_method ?? 'Bank Transfer');
        setNotes(data.notes ?? '');
      }
      setLoading(false);
    })();
  }, [id]);

  async function handleSave() {
    setError(null);
    const amountVal = parseAmount(amount);
    const amountErr = required(amount, 'Amount') ?? (amountVal === null || amountVal <= 0 ? 'Enter a valid amount greater than zero.' : null);
    const dateErr = required(date, 'Date');
    if (amountErr || dateErr) {
      setError(amountErr ?? dateErr);
      return;
    }
    const payload = {
      type,
      amount: amountVal,
      category: category.trim() || null,
      date,
      payment_method: paymentMethod,
      notes: notes.trim() || null,
    };
    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('transactions').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Updated transaction', `${type} of ${amountVal} was updated.`);
      showSuccess('Transaction updated.');
    } else {
      const { error: err } = await supabase.from('transactions').insert(payload);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Created transaction', `${type} of ${amountVal} was recorded.`);
      showSuccess('Transaction recorded.');
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading transaction…" />;

  return (
    <Screen>
      <OptionPicker label="Type" options={TRANSACTION_TYPES} value={type} onChange={setType} />
      <TextField label="Amount *" value={amount} onChangeText={setAmount} placeholder="e.g. 25000" keyboardType="decimal-pad" />
      <TextField label="Category" value={category} onChangeText={setCategory} placeholder="e.g. Project Payment, Rent, Software" />
      <TextField label="Date (YYYY-MM-DD) *" value={date} onChangeText={setDate} placeholder="2026-01-15" />
      <OptionPicker label="Payment Method" options={PAYMENT_METHODS} value={paymentMethod} onChange={setPaymentMethod} />
      <TextField label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional note" multiline />
      <Text style={styles.hint}>Financial records are strictly private and never shared publicly.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Add Transaction'} onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
