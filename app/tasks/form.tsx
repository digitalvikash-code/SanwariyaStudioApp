import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { required } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Project } from '../../types';

export default function TaskFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<string>('Medium');
  const [status, setStatus] = useState<string>('To Do');

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: projectData } = await supabase.from('projects').select('id,name').order('name');
      setProjects((projectData ?? []) as Project[]);
      if (id) {
        const { data } = await supabase.from('tasks').select('*').eq('id', id).maybeSingle();
        if (data) {
          setTitle(data.title);
          setDescription(data.description ?? '');
          setProjectId(data.project_id);
          setDueDate(data.due_date ?? '');
          setPriority(data.priority);
          setStatus(data.status);
        }
        setLoading(false);
      }
    })();
  }, [id]);

  async function handleSave() {
    setError(null);
    const titleErr = required(title, 'Task title');
    if (titleErr) {
      setError(titleErr);
      return;
    }
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      project_id: projectId,
      due_date: dueDate.trim() || null,
      priority,
      status,
    };
    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('tasks').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Updated task', `Task "${title.trim()}" was updated.`);
      showSuccess('Task updated.');
    } else {
      const { error: err } = await supabase.from('tasks').insert(payload);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Created task', `Task "${title.trim()}" was created.`);
      showSuccess('Task created.');
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading task…" />;

  return (
    <Screen>
      <TextField label="Task Title *" value={title} onChangeText={setTitle} placeholder="e.g. Send invoice to client" />
      <TextField label="Description" value={description} onChangeText={setDescription} placeholder="Details…" multiline />

      <Text style={styles.label}>Project</Text>
      <View style={styles.chips}>
        <Chip label="None" selected={projectId === null} onPress={() => setProjectId(null)} />
        {projects.map((p) => (
          <Chip key={p.id} label={p.name} selected={projectId === p.id} onPress={() => setProjectId(p.id)} />
        ))}
      </View>

      <TextField label="Due Date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="2026-02-01" />
      <OptionPicker label="Priority" options={TASK_PRIORITIES} value={priority} onChange={setPriority} />
      <OptionPicker label="Status" options={TASK_STATUSES} value={status} onChange={setStatus} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Create Task'} onPress={handleSave} loading={saving} />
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
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
