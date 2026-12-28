import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { StatusBadge, Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { confirmAction, showError } from '../../lib/helpers';
import { formatDate } from '../../lib/format';
import { TASK_STATUSES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Task } from '../../types';

export default function TasksScreen() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('tasks')
      .select('*, projects(name)')
      .order('due_date', { ascending: true, nullsFirst: false });
    setTasks((data ?? []) as Task[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      const matchesQuery = !q || t.title.toLowerCase().includes(q) || (t.projects?.name ?? '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [tasks, query, statusFilter]);

  async function cycleStatus(task: Task) {
    const order = ['To Do', 'In Progress', 'Completed'];
    const next = order[(order.indexOf(task.status) + 1) % order.length];
    const { error } = await supabase.from('tasks').update({ status: next }).eq('id', task.id);
    if (error) {
      showError(error.message);
      return;
    }
    if (next === 'Completed') {
      await logActivity('Completed task', `Task "${task.title}" was marked completed.`);
    }
    load();
  }

  async function handleDelete(task: Task) {
    const ok = await confirmAction('Delete task?', `"${task.title}" will be permanently removed.`, 'Delete');
    if (!ok) return;
    const { error } = await supabase.from('tasks').delete().eq('id', task.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted task', `Task "${task.title}" was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading tasks…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search tasks…" />
        <OptionPicker label="Status" options={['All', ...TASK_STATUSES]} value={statusFilter} onChange={setStatusFilter} />
        <Button title="+ New Task" onPress={() => router.push('/tasks/form')} />
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="checkmark-circle-outline"
          title={tasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}
          message={tasks.length === 0 ? 'Create tasks to keep your work organised.' : 'Try a different search or filter.'}
          actionLabel={tasks.length === 0 ? 'Create Task' : undefined}
          onAction={tasks.length === 0 ? () => router.push('/tasks/form') : undefined}
        />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onRefresh={load}
          refreshing={false}
          renderItem={({ item }) => (
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, item.status === 'Completed' && styles.completed]} numberOfLines={2}>
                  {item.title}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              <View style={styles.metaRow}>
                <Badge label={item.priority} tone={item.priority === 'High' ? 'error' : item.priority === 'Medium' ? 'warning' : 'neutral'} />
                {item.projects?.name ? <Text style={styles.meta}>{item.projects.name}</Text> : null}
                {item.due_date ? <Text style={styles.meta}>Due {formatDate(item.due_date)}</Text> : null}
              </View>
              <View style={styles.btnRow}>
                <View style={styles.btnFlex}>
                  <Button title="Advance Status" variant="secondary" onPress={() => cycleStatus(item)} />
                </View>
                <View style={styles.btnFlex}>
                  <Button title="Edit" variant="secondary" onPress={() => router.push(`/tasks/form?id=${item.id}`)} />
                </View>
                <View style={styles.btnFlex}>
                  <Button title="Delete" variant="ghost" onPress={() => handleDelete(item)} />
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm },
  list: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  card: { marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, flex: 1 },
  completed: { textDecorationLine: 'line-through', color: colors.textMuted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btnFlex: { flex: 1 },
});
