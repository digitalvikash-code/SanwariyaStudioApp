import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { required } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { NOTE_CATEGORIES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function NoteFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<string>('General');
  const [isPinned, setIsPinned] = useState(false);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('notes').select('*').eq('id', id).maybeSingle();
      if (data) {
        setTitle(data.title);
        setBody(data.body ?? '');
        setCategory(data.category);
        setIsPinned(data.is_pinned);
      }
      setLoading(false);
    })();
  }, [id]);

  async function handleSave() {
    setError(null);
    const titleErr = required(title, 'Note title');
    if (titleErr) {
      setError(titleErr);
      return;
    }
    const payload = {
      title: title.trim(),
      body: body.trim() || null,
      category,
      is_pinned: isPinned,
    };
    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('notes').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Updated note', `Note "${title.trim()}" was updated.`);
      showSuccess('Note updated.');
    } else {
      const { error: err } = await supabase.from('notes').insert(payload);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Created note', `Note "${title.trim()}" was created.`);
      showSuccess('Note created.');
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading note…" />;

  return (
    <Screen>
      <TextField label="Title *" value={title} onChangeText={setTitle} placeholder="e.g. New studio idea" />
      <TextField label="Note" value={body} onChangeText={setBody} placeholder="Write your thoughts…" multiline />
      <OptionPicker label="Category" options={NOTE_CATEGORIES} value={category} onChange={setCategory} />
      <ToggleRow label="Pin this note" description="Pinned notes stay at the top" value={isPinned} onChange={setIsPinned} />
      <Text style={styles.hint}>Notes are private by default and never shown publicly.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Create Note'} onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
