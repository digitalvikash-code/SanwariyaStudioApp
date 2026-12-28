import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { required } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function ServiceFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [pricingInfo, setPricingInfo] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isPublic, setIsPublic] = useState(false);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('services').select('*').eq('id', id).maybeSingle();
      if (data) {
        setName(data.name);
        setDescription(data.description ?? '');
        setCategory(data.category ?? '');
        setPricingInfo(data.pricing_info ?? '');
        setCoverUrl(data.cover_image_url ?? '');
        setIsActive(data.is_active);
        setIsPublic(data.is_public);
      }
      setLoading(false);
    })();
  }, [id]);

  async function handleSave() {
    setError(null);
    const nameErr = required(name, 'Service name');
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      category: category.trim() || null,
      pricing_info: pricingInfo.trim() || null,
      cover_image_url: coverUrl.trim() || null,
      is_active: isActive,
      is_public: isPublic,
    };
    setSaving(true);
    if (isEdit) {
      const { error: err } = await supabase.from('services').update(payload).eq('id', id);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Updated service', `Service "${name.trim()}" was updated.`);
      showSuccess('Service updated.');
    } else {
      const { error: err } = await supabase.from('services').insert(payload);
      if (err) {
        setSaving(false);
        showError(err.message);
        return;
      }
      await logActivity('Created service', `Service "${name.trim()}" was created.`);
      showSuccess('Service created.');
    }
    setSaving(false);
    router.back();
  }

  if (loading) return <Loading message="Loading service…" />;

  return (
    <Screen>
      <TextField label="Service Name *" value={name} onChangeText={setName} placeholder="e.g. Logo Design" />
      <TextField label="Description" value={description} onChangeText={setDescription} placeholder="What does this service include?" multiline />
      <TextField label="Category" value={category} onChangeText={setCategory} placeholder="e.g. Design, Development" />
      <TextField label="Pricing Information" value={pricingInfo} onChangeText={setPricingInfo} placeholder="e.g. Starting at ₹5,000" />
      <TextField label="Cover Image URL" value={coverUrl} onChangeText={setCoverUrl} placeholder="https://… (optional)" autoCapitalize="none" />
      <ToggleRow label="Active" description="Inactive services are hidden from lists" value={isActive} onChange={setIsActive} />
      <ToggleRow label="Publicly visible" description="Show this service in the public portfolio" value={isPublic} onChange={setIsPublic} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isEdit ? 'Save Changes' : 'Create Service'} onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
