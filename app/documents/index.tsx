import React, { useMemo, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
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
import { confirmAction, showError, showSuccess } from '../../lib/helpers';
import { formatDate, formatFileSize } from '../../lib/format';
import { DOCUMENT_KINDS } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';
import type { DocumentRecord, Project } from '../../types';

export default function DocumentsScreen() {
  const router = useRouter();
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('All');
  const [uploading, setUploading] = useState(false);

  async function load() {
    setLoading(true);
    const [{ data: docData }, { data: projectData }] = await Promise.all([
      supabase.from('documents').select('*, projects(name)').order('created_at', { ascending: false }),
      supabase.from('projects').select('id,name').order('name'),
    ]);
    setDocs((docData ?? []) as DocumentRecord[]);
    setProjects((projectData ?? []) as Project[]);
    setLoading(false);
  }

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      const matchesQuery = !q || d.name.toLowerCase().includes(q) || (d.projects?.name ?? '').toLowerCase().includes(q);
      const matchesKind = kindFilter === 'All' || d.kind === kindFilter;
      return matchesQuery && matchesKind;
    });
  }, [docs, query, kindFilter]);

  async function pickAndUpload(kind: 'Document' | 'Image') {
    setUploading(true);
    try {
      let asset: { uri: string; name: string; mimeType?: string; size?: number } | null = null;

      if (kind === 'Image') {
        const ImagePicker = await import('expo-image-picker');
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          showError('Photo permission is needed to upload images.');
          setUploading(false);
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
        if (result.canceled || !result.assets[0]) {
          setUploading(false);
          return;
        }
        const a = result.assets[0];
        asset = { uri: a.uri, name: a.fileName ?? `image-${Date.now()}.jpg`, mimeType: a.mimeType, size: a.fileSize };
      } else {
        const DocumentPicker = await import('expo-document-picker');
        const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
        if (result.canceled || !result.assets[0]) {
          setUploading(false);
          return;
        }
        const a = result.assets[0];
        asset = { uri: a.uri, name: a.name, mimeType: a.mimeType, size: a.size };
      }

      // Ask which project to attach to (defaults to none).
      const projectId = await chooseProject();
      if (projectId === undefined) {
        setUploading(false);
        return;
      }

      const FileSystem = await import('expo-file-system');
      const base64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: 'base64' });
      const ext = asset.name.split('.').pop()?.toLowerCase() ?? 'bin';
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(path, base64, { contentType: asset.mimeType ?? 'application/octet-stream', upsert: false });
      if (uploadError) {
        showError(`Upload failed: ${uploadError.message}`);
        setUploading(false);
        return;
      }

      const { data: publicUrl } = supabase.storage.from('documents').getPublicUrl(path);
      const { error: insertError } = await supabase.from('documents').insert({
        name: asset.name,
        kind,
        file_url: publicUrl.publicUrl,
        file_size: asset.size ?? null,
        mime_type: asset.mimeType ?? null,
        project_id: projectId,
      });
      if (insertError) {
        showError(insertError.message);
        setUploading(false);
        return;
      }
      await logActivity('Uploaded file', `File "${asset.name}" was uploaded to the library.`);
      showSuccess('File uploaded.');
      load();
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  /** Returns project id, null for "no project", or undefined if cancelled. */
  function chooseProject(): Promise<string | null | undefined> {
    return new Promise((resolve) => {
      if (projects.length === 0) {
        resolve(null);
        return;
      }
      // Simple native action sheet via Alert on Android/iOS.
      const { Alert, Platform } = require('react-native');
      if (Platform.OS === 'web') {
        const choice = globalThis.prompt?.(
          `Attach to project? Enter a number (1-${projects.length}) or leave blank for none:\n` +
            projects.map((p, i) => `${i + 1}. ${p.name}`).join('\n')
        );
        if (choice === null) {
          resolve(undefined);
          return;
        }
        const idx = parseInt(choice, 10) - 1;
        resolve(projects[idx]?.id ?? null);
        return;
      }
      const buttons = [
        { text: 'No project', onPress: () => resolve(null) },
        ...projects.slice(0, 8).map((p) => ({ text: p.name, onPress: () => resolve(p.id) })),
        { text: 'Cancel', style: 'cancel' as const, onPress: () => resolve(undefined) },
      ];
      Alert.alert('Attach to project?', 'Choose a project for this file, or none.', buttons);
    });
  }

  async function handleDelete(doc: DocumentRecord) {
    const ok = await confirmAction('Delete file?', `"${doc.name}" will be removed from the library and storage.`, 'Delete');
    if (!ok) return;
    // Best-effort storage removal (path is the last segment of the public URL).
    try {
      const path = doc.file_url.split('/documents/').pop();
      if (path) await supabase.storage.from('documents').remove([decodeURIComponent(path)]);
    } catch {
      /* ignore storage cleanup errors */
    }
    const { error } = await supabase.from('documents').delete().eq('id', doc.id);
    if (error) {
      showError(error.message);
      return;
    }
    await logActivity('Deleted file', `File "${doc.name}" was deleted.`);
    load();
  }

  if (loading) return <Loading message="Loading documents…" />;

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.pad}>
        <SearchBar value={query} onChange={setQuery} placeholder="Search files…" />
        <OptionPicker label="Type" options={['All', ...DOCUMENT_KINDS]} value={kindFilter} onChange={setKindFilter} />
        <View style={styles.btnRow}>
          <View style={styles.btnFlex}>
            <Button title="Upload File" onPress={() => pickAndUpload('Document')} loading={uploading} />
          </View>
          <View style={styles.btnFlex}>
            <Button title="Upload Image" variant="secondary" onPress={() => pickAndUpload('Image')} loading={uploading} />
          </View>
        </View>
      </View>
      {visible.length === 0 ? (
        <EmptyState
          icon="folder-outline"
          title={docs.length === 0 ? 'No files yet' : 'No matching files'}
          message={docs.length === 0 ? 'Upload documents and images to keep everything in one secure place.' : 'Try a different search or filter.'}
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
              {item.kind === 'Image' ? <Image source={{ uri: item.file_url }} style={styles.thumb} /> : null}
              <View style={styles.rowBetween}>
                <Text style={styles.title} numberOfLines={1}>{item.name}</Text>
                <Badge label={item.kind} tone="neutral" />
              </View>
              <Text style={styles.meta}>
                {formatFileSize(item.file_size)} • Added {formatDate(item.created_at)}
                {item.projects?.name ? ` • ${item.projects.name}` : ''}
              </Text>
              <View style={styles.btnRow}>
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
  thumb: { width: '100%', height: 140, borderRadius: 12, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, flex: 1 },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  btnFlex: { flex: 1 },
});
