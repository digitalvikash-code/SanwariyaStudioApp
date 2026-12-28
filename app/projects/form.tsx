import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { parseAmount, required, slugify } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { PROJECT_STATUSES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Client } from '../../types';

export default function ProjectFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [clientId, setClientId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<string>('Planning');
  const [budget, setBudget] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [publicTitle, setPublicTitle] = useState('');
  const [publicDescription, setPublicDescription] = useState('');

  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: clientData } = await supabase.from('clients').select('*').order('name');
      setClients((clientData ?? []) as Client[]);
      if (id) {
        const { data } = await supabase.from('projects').select('*').eq('id', id).maybeSingle();
        if (data) {
          setName(data.name);
          setDescription(data.description ?? '');
          setCategory(data.category ?? '');
          setClientId(data.client_id);
          setStartDate(data.start_date ?? '');
          setDeadline(data.deadline ?? '');
          setStatus(data.status);
          setBudget(data.budget != null ? String(data.budget) : '');
          setInternalNotes(data.internal_notes ?? '');
          setIsPublic(data.is_public);
          setPublicTitle(data.public_title ?? '');
          setPublicDescription(data.public_description ?? '');
        }
        setLoading(false);
      }
    })();
  }, [id]);

  async function handleSave() {
    setError(null);
    const nameErr = required(name, 'Project name');
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const budgetVal = budget.trim() ? parseAmount(budget) : null;
    if (budget.trim() && budgetVal === null) {
      setError('Budget must be a valid number.');
      return;
    }

    const payload: Record<string, unknown> = {
      name: name.trim(),
      description: description.trim() || null,
      category: category.trim() || null,
      client_id: clientId,
      start_date: startDate.trim() || null,
      deadline: deadline.trim() || null,
      status,
      budget: budgetVal,
      internal_notes: internalNotes.trim() || null,
      is_public: isPublic,
      public_title: publicTitle.trim() || null,
      public_description: publicDescription.trim() || null,
    };

    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('projects').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Updated project', `Project "${name.trim()}" was updated.`);
      showSuccess('Project updated.');
    } else {
      // New projects stay private by default; slug is generated on publish.
      payload.is_public = false;
      const { data, error: err } = await supabase.from('projects').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Created project', `Project "${name.trim()}" was created.`);
      showSuccess('Project created. It is private — publish it from the project page when ready.');
      setSaving(false);
      router.replace(`/projects/${data.id}`);
      return;
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading project…" />;

  return (
    <Screen>
      <TextField label="Project Name *" value={name} onChangeText={setName} placeholder="e.g. Brand Identity Redesign" />
      <TextField label="Description" value={description} onChangeText={setDescription} placeholder="What is this project about?" multiline />
      <TextField label="Category" value={category} onChangeText={setCategory} placeholder="e.g. Branding, Web, Video" />

      <Text style={styles.label}>Client</Text>
      <View style={styles.clientChips}>
        <Chip label="None" selected={clientId === null} onPress={() => setClientId(null)} />
        {clients.map((c) => (
          <Chip key={c.id} label={c.name} selected={clientId === c.id} onPress={() => setClientId(c.id)} />
        ))}
      </View>

      <TextField label="Start Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} placeholder="2026-01-15" />
      <TextField label="Deadline (YYYY-MM-DD)" value={deadline} onChangeText={setDeadline} placeholder="2026-03-01" />
      <OptionPicker label="Status" options={PROJECT_STATUSES} value={status} onChange={setStatus} />
      <TextField label="Budget (₹)" value={budget} onChangeText={setBudget} placeholder="e.g. 50000" keyboardType="decimal-pad" />
      <TextField label="Internal Notes (private)" value={internalNotes} onChangeText={setInternalNotes} placeholder="Only you can see this" multiline />

      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Public Visibility</Text>
      <Text style={styles.hint}>
        New projects are private by default. Use Publish on the project page to make it public. Public visitors never see
        budget, internal notes or client contact details.
      </Text>
      <ToggleRow label="Publicly visible" description="Show this project in the public portfolio" value={isPublic} onChange={setIsPublic} />
      {isPublic ? (
        <>
          <TextField label="Public Title" value={publicTitle} onChangeText={setPublicTitle} placeholder="Defaults to project name" />
          <TextField label="Public Description" value={publicDescription} onChangeText={setPublicDescription} placeholder="Defaults to project description" multiline />
        </>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Create Project'} onPress={handleSave} loading={saving} />
      <View style={styles.cancelWrap}>
        <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
      </View>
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
  clientChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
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
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
  cancelWrap: { marginTop: spacing.sm },
});
