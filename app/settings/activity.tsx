import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Loading } from '../../components/ui/Loading';
import { EmptyState } from '../../components/ui/EmptyState';
import { supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/format';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { ActivityLog } from '../../types';

export default function ActivityHistoryScreen() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    setLogs((data ?? []) as ActivityLog[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  if (loading) return <Loading message="Loading activity…" />;

  return (
    <Screen scroll={false} padded={false}>
      {logs.length === 0 ? (
        <EmptyState icon="time-outline" title="No activity recorded yet" message="Actions you take in the app will appear here." />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onRefresh={load}
          refreshing={false}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text style={styles.action}>{item.action}</Text>
                {item.details ? <Text style={styles.details}>{item.details}</Text> : null}
              </View>
              <Text style={styles.time}>{formatDateTime(item.created_at)}</Text>
            </View>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  flex: { flex: 1, paddingRight: spacing.md },
  action: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  details: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  time: { fontSize: fontSize.xs, color: colors.textMuted },
});
