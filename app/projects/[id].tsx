import React, { useCallback, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Loading';
import { EmptyState } from '../../components/ui/EmptyState';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { formatCurrency, formatDate } from '../../lib/format';
import { confirmAction, shareUrlForSlug, showError, showSuccess } from '../../lib/helpers';
import { randomSlug, slugify } from '../../lib/validation';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { DocumentRecord, Project } from '../../types';

export default function ProjectDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('projects').select('*, clients(name)').eq('id', id).maybeSingle();
    setProject((data as Project) ?? null);
    const { data: docData } = await supabase
      .from('documents')
      .select('*')
      .eq('project_id', id)
      .order('created_at', { ascending: false });
    setDocs((docData ?? []) as DocumentRecord[]);
    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handlePublish() {
    if (!project) return;
    setBusy(true);
    const slug = project.public_slug ?? `${slugify(project.name)}-${randomSlug()}`;
    const { error } = await supabase
      .from('projects')
      .update({ is_public: true, public_slug: slug })
      .eq('id', project.id);
    setBusy(false);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Published project', `Project "${project.name}" was published publicly.`);
    showSuccess('Project published. Share the link from the Portfolio screen.');
    load();
  }

  async function handleUnpublish() {
    if (!project) return;
    const ok = await confirmAction('Unpublish project?', 'The public link will stop working immediately.', 'Unpublish');
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.from('projects').update({ is_public: false }).eq('id', project.id);
    setBusy(false);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Unpublished project', `Project "${project.name}" was unpublished.`);
    showSuccess('Project unpublished.');
    load();
  }

  async function handleDelete() {
    if (!project) return;
    const ok = await confirmAction('Delete project?', `"${project.name}" and its links will be permanently deleted. This cannot be undone.`, 'Delete');
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.from('projects').delete().eq('id', project.id);
    setBusy(false);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted project', `Project "${project.name}" was deleted.`);
    router.back();
  }

  async function handleCopyLink() {
    if (!project?.public_slug) return;
    const url = shareUrlForSlug(project.public_slug);
    try {
      // Clipboard is available via expo-clipboard on native; use a graceful fallback.
      const Clipboard = await import('expo-clipboard').catch(() => null);
      if (Clipboard) {
        await Clipboard.setStringAsync(url);
        showSuccess('Share link copied to clipboard.');
      } else {
        showSuccess(`Share link: ${url}`);
      }
    } catch {
      showSuccess(`Share link: ${url}`);
    }
  }

  if (loading) return <Loading message="Loading project…" />;
  if (!project) {
    return (
      <Screen>
        <EmptyState icon="folder-outline" title="Project not found" message="It may have been deleted." />
      </Screen>
    );
  }

  return (
    <Screen>
      {project.cover_image_url ? (
        <Image source={{ uri: project.cover_image_url }} style={styles.cover} resizeMode="cover" />
      ) : null}

      <View style={styles.headerRow}>
        <Text style={styles.title}>{project.name}</Text>
        <StatusBadge status={project.status} />
      </View>
      <Text style={styles.meta}>
        {project.clients?.name ? `${project.clients.name} • ` : ''}
        {project.category ?? 'General'}
      </Text>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Details</Text>
        <DetailRow label="Start Date" value={formatDate(project.start_date)} />
        <DetailRow label="Deadline" value={formatDate(project.deadline)} />
        <DetailRow label="Budget (private)" value={project.budget ? formatCurrency(project.budget) : '—'} />
        {project.description ? <DetailRow label="Description" value={project.description} /> : null}
        {project.internal_notes ? <DetailRow label="Internal Notes (private)" value={project.internal_notes} /> : null}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Public Visibility</Text>
        <Text style={styles.hint}>
          {project.is_public
            ? 'This project is visible in the public portfolio. Only the public title, description and approved images are shown — never budget, notes or client contacts.'
            : 'This project is private. Publish it to generate a public share link.'}
        </Text>
        {project.is_public ? (
          <>
            <DetailRow label="Public Title" value={project.public_title ?? project.name} />
            <DetailRow label="Share Link" value={shareUrlForSlug(project.public_slug ?? '')} />
            <View style={styles.btnRow}>
              <View style={styles.btnFlex}>
                <Button title="Copy Link" variant="secondary" onPress={handleCopyLink} />
              </View>
              <View style={styles.btnFlex}>
                <Button title="Unpublish" variant="secondary" onPress={handleUnpublish} loading={busy} />
              </View>
            </View>
          </>
        ) : (
          <Button title="Publish Project" onPress={handlePublish} loading={busy} />
        )}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Attached Files ({docs.length})</Text>
        {docs.length === 0 ? (
          <Text style={styles.hint}>No files attached. Add files from the Library and link them to this project.</Text>
        ) : (
          docs.map((d) => (
            <View key={d.id} style={styles.docRow}>
              <Text style={styles.docName} numberOfLines={1}>{d.name}</Text>
              <Text style={styles.docKind}>{d.kind}</Text>
            </View>
          ))
        )}
        <Button title="Open Library" variant="secondary" onPress={() => router.push('/documents')} />
      </Card>

      <View style={styles.btnRow}>
        <View style={styles.btnFlex}>
          <Button title="Edit Project" onPress={() => router.push(`/projects/form?id=${project.id}`)} />
        </View>
        <View style={styles.btnFlex}>
          <Button title="Delete" variant="danger" onPress={handleDelete} loading={busy} />
        </View>
      </View>
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', height: 180, borderRadius: 16, marginBottom: spacing.lg },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text, flex: 1 },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.lg },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  detailRow: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel: { fontSize: fontSize.xs, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase' },
  detailValue: { fontSize: fontSize.md, color: colors.text, marginTop: 2, lineHeight: 22 },
  btnRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  btnFlex: { flex: 1 },
  docRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  docName: { fontSize: fontSize.sm, color: colors.text, flex: 1, paddingRight: spacing.sm },
  docKind: { fontSize: fontSize.xs, color: colors.textMuted },
});
