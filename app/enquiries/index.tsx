import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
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
import { logActivity } from '../../lib/auth';
import { confirmAction, showError } from '../../lib/helpers';
import { formatDateTime } from '../../lib/format';
import { ENQUIRY_STATUSES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Enquiry } from '../../types';

export default function EnquiriesScreen() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('enquiries').select('*').order('created_at', { ascending: false });
    setEnquiries((data ?? []) as Enquiry[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enquiries.filter((e) => {
      const matchesQuery =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.subject ?? '').toLowerCase().includes(q) ||
        e.message.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || e.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [enquiries, query, statusFilter]);

  async function setStatus(enquiry: Enquiry, status: string) {
    const { error } = await supabase.from('enquiries').update({ status }).eq('id', enquiry.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Updated enquiry', `Enquiry from ${enquiry.name} marked as ${status}.`);
    load();
  }

  async function handleDelete(enquiry: Enquiry) {
    const ok = await confirmAction('Delete enquiry?', `Message from ${enquiry.name} will be permanently removed.`, 'Delete');
    if (!ok) return;
    const { error } = await supabase.from('enquiries').delete().eq('id', enquiry.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted enquiry', `Enquiry from ${enquiry.name} was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading enquiries…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search enquiries…" />
        <OptionPicker label="Status" options={['All', ...ENQUIRY_STATUSES]} value={statusFilter} onChange={setStatusFilter} />
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="mail-unread-outline"
          title={enquiries.length === 0 ? 'No enquiries yet' : 'No matching enquiries'}
          message={
            enquiries.length === 0
              ? 'When visitors submit the public enquiry form, their messages will appear here.'
              : 'Try a different search or filter.'
          }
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
                  <Text style={styles.meta}>{item.email}</Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
              {item.subject ? <Text style={styles.subject}>{item.subject}</Text> : null}
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.meta}>{formatDateTime(item.created_at)}</Text>
              <View style={styles.btnRow}>
                {ENQUIRY_STATUSES.filter((s) => s !== item.status).map((s) => (
                  <View key={s} style={styles.btnFlex}>
                    <Button title={`Mark ${s}`} variant="secondary" onPress={() => setStatus(item, s)} />
                  </View>
                ))}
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  flex: { flex: 1 },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  subject: { fontSize: fontSize.md, fontWeight: '600', color: colors.text, marginTop: spacing.sm },
  message: { fontSize: fontSize.sm, color: colors.text, marginTop: spacing.sm, lineHeight: 21 },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' },
  btnFlex: { flexGrow: 1, flexBasis: '30%' },
});
