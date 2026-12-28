import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { confirmAction, showError } from '../../lib/helpers';
import { formatDate } from '../../lib/format';
import { NOTE_CATEGORIES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Note } from '../../types';

export default function NotesScreen() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('notes')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('updated_at', { ascending: false });
    setNotes((data ?? []) as Note[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const matchesQuery = !q || n.title.toLowerCase().includes(q) || (n.body ?? '').toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'All' || n.category === categoryFilter;
      return matchesQuery && matchesCategory;
    });
  }, [notes, query, categoryFilter]);

  async function togglePin(note: Note) {
    const { error } = await supabase.from('notes').update({ is_pinned: !note.is_pinned }).eq('id', note.id);
    if (error) {
      showError(error.message);
      return;
    }
    load();
  }

  async function handleDelete(note: Note) {
    const ok = await confirmAction('Delete note?', `"${note.title}" will be permanently removed.`, 'Delete');
    if (!ok) return;
    const { error } = await supabase.from('notes').delete().eq('id', note.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted note', `Note "${note.title}" was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading notes…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search notes…" />
        <OptionPicker label="Category" options={['All', ...NOTE_CATEGORIES]} value={categoryFilter} onChange={setCategoryFilter} />
        <Button title="+ New Note" onPress={() => router.push('/notes/form')} />
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="bulb-outline"
          title={notes.length === 0 ? 'No notes yet' : 'No matching notes'}
          message={notes.length === 0 ? 'Capture ideas, meeting notes and reminders here. Everything stays private.' : 'Try a different search or filter.'}
          actionLabel={notes.length === 0 ? 'Create Note' : undefined}
          onAction={notes.length === 0 ? () => router.push('/notes/form') : undefined}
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
                <Text style={styles.title} numberOfLines={1}>
                  {item.is_pinned ? '📌 ' : ''}{item.title}
                </Text>
                <Badge label={item.category} tone="accent" />
              </View>
              {item.body ? <Text style={styles.body} numberOfLines={3}>{item.body}</Text> : null}
              <Text style={styles.meta}>Updated {formatDate(item.updated_at)}</Text>
              <View style={styles.btnRow}>
                <View style={styles.btnFlex}>
                  <Button title={item.is_pinned ? 'Unpin' : 'Pin'} variant="secondary" onPress={() => togglePin(item)} />
                </View>
                <View style={styles.btnFlex}>
                  <Button title="Edit" variant="secondary" onPress={() => router.push(`/notes/form?id=${item.id}`)} />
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, flex: 1 },
  body: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.sm, lineHeight: 20 },
  meta: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: spacing.sm },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btnFlex: { flex: 1 },
});
