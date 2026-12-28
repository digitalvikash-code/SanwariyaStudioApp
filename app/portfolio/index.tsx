import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { shareUrlForSlug, showError, showSuccess } from '../../lib/helpers';
import { useCompanySettings } from '../../hooks/useCompanySettings';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { Project, Service } from '../../types';

export default function PortfolioScreen() {
  const router = useRouter();
  const { settings, refresh } = useCompanySettings();
  const [projects, setProjects] = useState<Project[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    const [{ data: projectData }, { data: serviceData }] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('services').select('*').order('created_at', { ascending: false }),
    ]);
    setProjects((projectData ?? []) as Project[]);
    setServices((serviceData ?? []) as Service[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
      refresh();
    }, [load, refresh])
  );

  async function togglePortfolioEnabled() {
    if (!settings) return;
    setBusy(true);
    const { error } = await supabase
      .from('company_settings')
      .update({ public_portfolio_enabled: !settings.public_portfolio_enabled })
      .eq('id', 1);
    setBusy(false);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity(
      settings.public_portfolio_enabled ? 'Disabled public portfolio' : 'Enabled public portfolio',
      'Public portfolio visibility was changed.'
    );
    refresh();
  }

  async function copyLink(slug: string) {
    const url = shareUrlForSlug(slug);
    try {
      const Clipboard = await import('expo-clipboard');
      await Clipboard.setStringAsync(url);
      showSuccess('Share link copied to clipboard.');
    } catch {
      showSuccess(`Share link: ${url}`);
    }
  }

  async function preview(slug: string) {
    router.push(`/public/${slug}` as never);
  }

  if (loading) return <Loading message="Loading portfolio…" />;

  const published = projects.filter((p) => p.is_public);
  const publicServices = services.filter((s) => s.is_public && s.is_active);

  return (
    <Screen>
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Public Portfolio</Text>
        <Text style={styles.hint}>
          {settings?.public_portfolio_enabled
            ? 'Your public portfolio is enabled. Published projects and public services are visible to anyone with the link.'
            : 'The public portfolio is currently disabled. Enable it to share published projects with clients.'}
        </Text>
        <Button
          title={settings?.public_portfolio_enabled ? 'Disable Portfolio' : 'Enable Portfolio'}
          variant={settings?.public_portfolio_enabled ? 'secondary' : 'primary'}
          onPress={togglePortfolioEnabled}
          loading={busy}
        />
        <Text style={styles.hint}>
          Security: public visitors only ever see approved fields (public title, description, images, and the company
          details you approved in Company Profile). Budgets, internal notes, client contacts, invoices, finance and
          tasks are never exposed.
        </Text>
      </Card>

      <Text style={styles.sectionTitle}>Published Projects ({published.length})</Text>
      {published.length === 0 ? (
        <EmptyState
          icon="globe-outline"
          title="Nothing published yet"
          message="Open a project and tap Publish to make it visible here."
          actionLabel="Go to Projects"
          onAction={() => router.push('/projects')}
        />
      ) : (
        published.map((p) => (
          <Card key={p.id} style={styles.card}>
            {p.cover_image_url ? <Image source={{ uri: p.cover_image_url }} style={styles.cover} /> : null}
            <View style={styles.rowBetween}>
              <Text style={styles.title} numberOfLines={1}>{p.public_title ?? p.name}</Text>
              <Badge label="Published" tone="success" />
            </View>
            <Text style={styles.meta} numberOfLines={2}>{p.public_description ?? p.description ?? ''}</Text>
            <View style={styles.btnRow}>
              <View style={styles.btnFlex}>
                <Button title="Copy Link" variant="secondary" onPress={() => p.public_slug && copyLink(p.public_slug)} />
              </View>
              <View style={styles.btnFlex}>
                <Button title="Preview" variant="secondary" onPress={() => p.public_slug && preview(p.public_slug)} />
              </View>
              <View style={styles.btnFlex}>
                <Button title="Edit" variant="ghost" onPress={() => router.push(`/projects/${p.id}`)} />
              </View>
            </View>
          </Card>
        ))
      )}

      <Text style={styles.sectionTitle}>Public Services ({publicServices.length})</Text>
      {publicServices.length === 0 ? (
        <Text style={styles.hint}>No public services. Mark services as publicly visible in the Services screen.</Text>
      ) : (
        publicServices.map((s) => (
          <Card key={s.id} style={styles.card}>
            <Text style={styles.title}>{s.name}</Text>
            {s.description ? <Text style={styles.meta} numberOfLines={2}>{s.description}</Text> : null}
            {s.pricing_info ? <Text style={styles.pricing}>{s.pricing_info}</Text> : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginBottom: spacing.md, marginTop: spacing.sm },
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  card: { marginBottom: spacing.md },
  cover: { width: '100%', height: 140, borderRadius: 12, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, flex: 1 },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4, lineHeight: 20 },
  pricing: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btnFlex: { flex: 1 },
});
