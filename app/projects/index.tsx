import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { StatusBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { formatCurrency, formatDate } from '../../lib/format';
import { PROJECT_STATUSES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Project } from '../../types';

type SortKey = 'Newest' | 'Oldest' | 'Deadline' | 'Name';

export default function ProjectsScreen() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sort, setSort] = useState<SortKey>('Newest');

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('projects')
      .select('*, clients(name)')
      .order('created_at', { ascending: false });
    setProjects((data ?? []) as Project[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    let list = projects.filter((p) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.category ?? '').toLowerCase().includes(q) ||
        (p.clients?.name ?? '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
    switch (sort) {
      case 'Oldest':
        list = [...list].sort((a, b) => a.created_at.localeCompare(b.created_at));
        break;
      case 'Deadline':
        list = [...list].sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'));
        break;
      case 'Name':
        list = [...list].sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }
    return list;
  }, [projects, query, statusFilter, sort]);

  if (loading) return <Loading message="Loading projects…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search projects, category, client…" />
        <OptionPicker label="Status" options={['All', ...PROJECT_STATUSES]} value={statusFilter} onChange={setStatusFilter} />
        <OptionPicker label="Sort by" options={['Newest', 'Oldest', 'Deadline', 'Name']} value={sort} onChange={(v) => setSort(v as SortKey)} />
        <Button title="+ New Project" onPress={() => router.push('/projects/form')} />
      </View>

      {visible.length === 0 ? (
        <EmptyState
          icon="folder-outline"
          title={projects.length === 0 ? 'No projects yet' : 'No matching projects'}
          message={projects.length === 0 ? 'Create your first project to start tracking work.' : 'Try a different search or filter.'}
          actionLabel={projects.length === 0 ? 'Create Project' : undefined}
          onAction={projects.length === 0 ? () => router.push('/projects/form') : undefined}
        />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onRefresh={load}
          refreshing={false}
          renderItem={({ item }) => (
            <Card style={styles.card} onPress={() => router.push(`/projects/${item.id}`)}>
              <View style={styles.rowBetween}>
                <Text style={styles.title} numberOfLines={1}>{item.name}</Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={styles.meta}>
                {item.clients?.name ? `${item.clients.name} • ` : ''}
                {item.category ?? 'General'}
                {item.deadline ? ` • Due ${formatDate(item.deadline)}` : ''}
              </Text>
              <View style={styles.rowBetween}>
                <Text style={styles.budget}>{item.budget ? formatCurrency(item.budget) : 'No budget set'}</Text>
                {item.is_public ? <Text style={styles.publicTag}>● Published</Text> : <Text style={styles.privateTag}>Private</Text>}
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, flex: 1, paddingRight: spacing.sm },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: 4 },
  budget: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text },
  publicTag: { fontSize: fontSize.xs, fontWeight: '700', color: colors.success },
  privateTag: { fontSize: fontSize.xs, fontWeight: '700', color: colors.textMuted },
});
