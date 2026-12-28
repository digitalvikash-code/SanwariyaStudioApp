import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { confirmAction, showError } from '../../lib/helpers';
import { formatDate } from '../../lib/format';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Client } from '../../types';

export default function ClientsScreen() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('clients').select('*').order('name');
    setClients((data ?? []) as Client[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.company ?? '').toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.phone ?? '').includes(q)
    );
  }, [clients, query]);

  async function handleDelete(client: Client) {
    const ok = await confirmAction('Delete client?', `"${client.name}" will be permanently removed. Projects linked to this client will keep their data but lose the link.`, 'Delete');
    if (!ok) return;
    const { error } = await supabase.from('clients').delete().eq('id', client.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted client', `Client "${client.name}" was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading clients…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search clients…" />
        <Button title="+ New Client" onPress={() => router.push('/clients/form')} />
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title={clients.length === 0 ? 'No clients yet' : 'No matching clients'}
          message={clients.length === 0 ? 'Add your first client to link them to projects and invoices.' : 'Try a different search.'}
          actionLabel={clients.length === 0 ? 'Add Client' : undefined}
          onAction={clients.length === 0 ? () => router.push('/clients/form') : undefined}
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
                <View style={styles.flex}>
                  <Text style={styles.title}>{item.name}</Text>
                  {item.company ? <Text style={styles.meta}>{item.company}</Text> : null}
                  {item.email ? <Text style={styles.meta}>{item.email}</Text> : null}
                  {item.phone ? <Text style={styles.meta}>{item.phone}</Text> : null}
                  <Text style={styles.meta}>Added {formatDate(item.created_at)}</Text>
                </View>
                <View style={styles.actions}>
                  <Button title="Edit" variant="secondary" onPress={() => router.push(`/clients/form?id=${item.id}`)} />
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  flex: { flex: 1 },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  actions: { gap: spacing.xs, minWidth: 92 },
});
