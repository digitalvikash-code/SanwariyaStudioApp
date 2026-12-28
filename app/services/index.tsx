import React, { useMemo, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { Button } from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { confirmAction, showError } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Service } from '../../types';

export default function ServicesScreen() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('services').select('*').order('created_at', { ascending: false });
    setServices((data ?? []) as Service[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.category ?? '').toLowerCase().includes(q)
    );
  }, [services, query]);

  async function toggleActive(service: Service) {
    const { error } = await supabase.from('services').update({ is_active: !service.is_active }).eq('id', service.id);
    if (error) {
      showError(error.message);
      return;
    }
    load();
  }

  async function handleDelete(service: Service) {
    const ok = await confirmAction('Delete service?', `"${service.name}" will be permanently removed.`, 'Delete');
    if (!ok) return;
    const { error } = await supabase.from('services').delete().eq('id', service.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted service', `Service "${service.name}" was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading services…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search services…" />
        <Button title="+ New Service" onPress={() => router.push('/services/form')} />
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="pricetag-outline"
          title={services.length === 0 ? 'No services yet' : 'No matching services'}
          message={services.length === 0 ? 'Add the services you offer so they can appear in your portfolio.' : 'Try a different search.'}
          actionLabel={services.length === 0 ? 'Add Service' : undefined}
          onAction={services.length === 0 ? () => router.push('/services/form') : undefined}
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
              {item.cover_image_url ? <Image source={{ uri: item.cover_image_url }} style={styles.cover} /> : null}
              <View style={styles.rowBetween}>
                <Text style={styles.title} numberOfLines={1}>{item.name}</Text>
                <Badge label={item.is_active ? 'Active' : 'Inactive'} tone={item.is_active ? 'success' : 'neutral'} />
              </View>
              {item.category ? <Text style={styles.meta}>{item.category}</Text> : null}
              {item.description ? <Text style={styles.meta} numberOfLines={2}>{item.description}</Text> : null}
              {item.pricing_info ? <Text style={styles.pricing}>{item.pricing_info}</Text> : null}
              <View style={styles.btnRow}>
                <View style={styles.btnFlex}>
                  <Button title="Edit" variant="secondary" onPress={() => router.push(`/services/form?id=${item.id}`)} />
                </View>
                <View style={styles.btnFlex}>
                  <Button title={item.is_active ? 'Deactivate' : 'Activate'} variant="secondary" onPress={() => toggleActive(item)} />
                </View>
                <View style={styles.btnFlex}>
                  <Button title="Delete" variant="ghost" onPress={() => handleDelete(item)} />
                </View>
              </View>
              {item.is_public ? <Text style={styles.publicTag}>● Visible in public portfolio</Text> : null}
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
  cover: { width: '100%', height: 140, borderRadius: 12, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, flex: 1, paddingRight: spacing.sm },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2, lineHeight: 20 },
  pricing: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btnFlex: { flex: 1 },
  publicTag: { fontSize: fontSize.xs, fontWeight: '700', color: colors.success, marginTop: spacing.sm },
});
