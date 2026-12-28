import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { optionalEmail, required } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function ClientFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('clients').select('*').eq('id', id).maybeSingle();
      if (data) {
        setName(data.name);
        setCompany(data.company ?? '');
        setEmail(data.email ?? '');
        setPhone(data.phone ?? '');
        setAddress(data.address ?? '');
        setNotes(data.notes ?? '');
      }
      setLoading(false);
    })();
  }, [id]);

  async function handleSave() {
    setError(null);
    const nameErr = required(name, 'Client name');
    const emailErr = optionalEmail(email);
    if (nameErr || emailErr) {
      setError(nameErr ?? emailErr);
      return;
    }
    const payload = {
      name: name.trim(),
      company: company.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      notes: notes.trim() || null,
    };
    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('clients').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Updated client', `Client "${name.trim()}" was updated.`);
      showSuccess('Client updated.');
    } else {
      const { error: err } = await supabase.from('clients').insert(payload);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Created client', `Client "${name.trim()}" was created.`);
      showSuccess('Client created.');
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading client…" />;

  return (
    <Screen>
      <TextField label="Client Name *" value={name} onChangeText={setName} placeholder="e.g. Rahul Sharma" />
      <TextField label="Company" value={company} onChangeText={setCompany} placeholder="e.g. Sharma Enterprises" />
      <TextField label="Email" value={email} onChangeText={setEmail} placeholder="client@example.com" keyboardType="email-address" autoCapitalize="none" />
      <TextField label="Phone" value={phone} onChangeText={setPhone} placeholder="+91 98765 43210" keyboardType="phone-pad" />
      <TextField label="Address" value={address} onChangeText={setAddress} placeholder="City, State" multiline />
      <TextField label="Notes (private)" value={notes} onChangeText={setNotes} placeholder="Anything to remember about this client" multiline />
      <Text style={styles.hint}>Client information is always private and never shown publicly.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Create Client'} onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
