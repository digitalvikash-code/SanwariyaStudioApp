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
import { optionalEmail, required } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function TeamFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Active');

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('team_members').select('*').eq('id', id).maybeSingle();
      if (data) {
        setName(data.name);
        setRole(data.role ?? '');
        setProfileUrl(data.profile_image_url ?? '');
        setEmail(data.email ?? '');
        setPhone(data.phone ?? '');
        setDescription(data.description ?? '');
        setStatus(data.status);
      }
      setLoading(false);
    })();
  }, [id]);

  async function handleSave() {
    setError(null);
    const nameErr = required(name, 'Name');
    const emailErr = optionalEmail(email);
    if (nameErr || emailErr) {
      setError(nameErr ?? emailErr);
      return;
    }
    const payload = {
      name: name.trim(),
      role: role.trim() || null,
      profile_image_url: profileUrl.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      description: description.trim() || null,
      status,
    };
    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('team_members').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Updated team member', `Team member "${name.trim()}" was updated.`);
      showSuccess('Team member updated.');
    } else {
      const { error: err } = await supabase.from('team_members').insert(payload);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Created team member', `Team member "${name.trim()}" was created.`);
      showSuccess('Team member created.');
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading member…" />;

  return (
    <Screen>
      <TextField label="Name *" value={name} onChangeText={setName} placeholder="e.g. Priya Verma" />
      <TextField label="Role" value={role} onChangeText={setRole} placeholder="e.g. Designer, Developer" />
      <TextField label="Profile Image URL" value={profileUrl} onChangeText={setProfileUrl} placeholder="https://… (optional)" autoCapitalize="none" />
      <TextField label="Email (private)" value={email} onChangeText={setEmail} placeholder="member@example.com" keyboardType="email-address" autoCapitalize="none" />
      <TextField label="Phone (private)" value={phone} onChangeText={setPhone} placeholder="+91 …" keyboardType="phone-pad" />
      <TextField label="Description" value={description} onChangeText={setDescription} placeholder="Short bio" multiline />
      <OptionPicker label="Status" options={['Active', 'Inactive']} value={status} onChange={setStatus} />
      <Text style={styles.hint}>Contact details are private and are never shown publicly.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Create Member'} onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
