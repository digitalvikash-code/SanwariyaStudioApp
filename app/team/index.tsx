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
import type { TeamMember } from '../../types';

export default function TeamScreen() {
  const router = useRouter();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('team_members').select('*').order('name');
    setMembers((data ?? []) as TeamMember[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.role ?? '').toLowerCase().includes(q)
    );
  }, [members, query]);

  async function handleDelete(member: TeamMember) {
    const ok = await confirmAction('Delete team member?', `"${member.name}" will be permanently removed.`, 'Delete');
    if (!ok) return;
    const { error } = await supabase.from('team_members').delete().eq('id', member.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted team member', `Team member "${member.name}" was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading team…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search team…" />
        <Button title="+ New Member" onPress={() => router.push('/team/form')} />
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title={members.length === 0 ? 'No team members yet' : 'No matching members'}
          message={members.length === 0 ? 'Add people who work with you.' : 'Try a different search.'}
          actionLabel={members.length === 0 ? 'Add Member' : undefined}
          onAction={members.length === 0 ? () => router.push('/team/form') : undefined}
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
              <View style={styles.row}>
                {item.profile_image_url ? (
                  <Image source={{ uri: item.profile_image_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
                <View style={styles.flex}>
                  <Text style={styles.title}>{item.name}</Text>
                  {item.role ? <Text style={styles.meta}>{item.role}</Text> : null}
                  {item.description ? <Text style={styles.meta} numberOfLines={2}>{item.description}</Text> : null}
                  <View style={styles.badgeRow}>
                    <Badge label={item.status} tone={item.status === 'Active' ? 'success' : 'neutral'} />
                  </View>
                </View>
              </View>
              <View style={styles.btnRow}>
                <View style={styles.btnFlex}>
                  <Button title="Edit" variant="secondary" onPress={() => router.push(`/team/form?id=${item.id}`)} />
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
  row: { flexDirection: 'row', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primaryText, fontSize: fontSize.xl, fontWeight: '800' },
  flex: { flex: 1 },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2, lineHeight: 20 },
  badgeRow: { marginTop: spacing.sm },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btnFlex: { flex: 1 },
});
