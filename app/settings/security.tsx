import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { updatePassword } from '../../lib/auth';
import { logActivity } from '../../lib/auth';
import { required } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function SecurityScreen() {
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setError(null);
    const curErr = required(current, 'Current password');
    const newErr = required(newPass, 'New password');
    const confErr = required(confirm, 'Confirm password');
    if (curErr || newErr || confErr) {
      setError(curErr ?? newErr ?? confErr);
      return;
    }
    if (newPass !== confirm) {
      setError('New passwords do not match.');
      return;
    }
    if (newPass.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    const { error: err } = await updatePassword(newPass);
    setSaving(false);
    if (err) {
      showError(err.message);
      return;
    }
    await logActivity('Changed password', 'Administrator password was changed.');
    showSuccess('Password updated. Please sign in again.');
    await supabase.auth.signOut();
    router.replace('/(auth)/login');
  }

  return (
    <Screen>
      <Text style={styles.hint}>
        Change your administrator password. After updating, you will be signed out and must sign in again.
      </Text>
      <TextField
        label="Current Password *"
        value={current}
        onChangeText={setCurrent}
        placeholder="••••••••"
        secureTextEntry
        autoCapitalize="none"
      />
      <TextField
        label="New Password *"
        value={newPass}
        onChangeText={setNewPass}
        placeholder="••••••••"
        secureTextEntry
        autoCapitalize="none"
      />
      <TextField
        label="Confirm New Password *"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="••••••••"
        secureTextEntry
        autoCapitalize="none"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title="Change Password" onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.lg },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
