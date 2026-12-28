import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { TextField } from '../../components/ui/TextField';
import { OptionPicker } from '../../components/ui/OptionPicker';
import { ToggleRow } from '../../components/ui/ToggleRow';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { setCurrency } from '../../lib/format';
import { showError, showSuccess } from '../../lib/helpers';
import { CURRENCIES } from '../../constants/statuses';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function CompanyProfileScreen() {
  const router = useRouter();
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('company_settings').select('*').eq('id', 1).maybeSingle();
      setSettings((data as Record<string, unknown>) ?? {});
      setLoading(false);
    })();
  }, []);

  async function handleSave() {
    setError(null);
    setSaving(true);
    const payload = {
      company_name: String(settings.company_name ?? '').trim(),
      tagline: String(settings.tagline ?? '').trim(),
      description: String(settings.description ?? '').trim(),
      email: String(settings.email ?? '').trim(),
      phone: String(settings.phone ?? '').trim(),
      address: String(settings.address ?? '').trim(),
      website: String(settings.website ?? '').trim(),
      logo_url: String(settings.logo_url ?? '').trim(),
      social_links: settings.social_links ?? {},
      currency: String(settings.currency ?? 'INR'),
      currency_symbol: String(settings.currency_symbol ?? '₹'),
      public_portfolio_enabled: Boolean(settings.public_portfolio_enabled),
      public_show_email: Boolean(settings.public_show_email),
      public_show_phone: Boolean(settings.public_show_phone),
      public_show_address: Boolean(settings.public_show_address),
      enquiry_form_enabled: Boolean(settings.enquiry_form_enabled),
    };
    const { error: err } = await supabase.from('company_settings').upsert(payload).eq('id', 1);
    setSaving(false);
    if (err) {
      showError(err.message);
      return;
    }
    setCurrency(payload.currency, payload.currency_symbol);
    await logActivity('Updated company profile', 'Company settings were updated.');
    showSuccess('Company profile updated.');
    router.back();
  }

  function update(key: string, value: unknown) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function updateSocial(key: string, value: string) {
    setSettings((prev) => ({
      ...prev,
      social_links: { ...(prev.social_links as Record<string, string>), [key]: value },
    }));
  }

  if (loading) return <Loading message="Loading profile…" />;

  return (
    <Screen>
      <Text style={styles.label}>Logo URL</Text>
      {String(settings.logo_url ?? '').trim() ? (
        <Image source={{ uri: String(settings.logo_url) }} style={styles.logo} />
      ) : null}
      <TextField
        label="Logo URL"
        value={String(settings.logo_url ?? '')}
        onChangeText={(v) => update('logo_url', v)}
        placeholder="https://…/logo.png (recommended: 200×200)"
        autoCapitalize="none"
      />

      <TextField label="Company Name" value={String(settings.company_name ?? '')} onChangeText={(v) => update('company_name', v)} placeholder="SanwariyaStudio" />
      <TextField label="Tagline" value={String(settings.tagline ?? '')} onChangeText={(v) => update('tagline', v)} placeholder="Creative solutions for bold brands" />
      <TextField label="Description" value={String(settings.description ?? '')} onChangeText={(v) => update('description', v)} placeholder="Tell visitors about your company" multiline />

      <Text style={styles.sectionTitle}>Contact Details</Text>
      <TextField label="Email" value={String(settings.email ?? '')} onChangeText={(v) => update('email', v)} placeholder="hello@yourcompany.com" keyboardType="email-address" autoCapitalize="none" />
      <TextField label="Phone" value={String(settings.phone ?? '')} onChangeText={(v) => update('phone', v)} placeholder="+91 12345 67890" keyboardType="phone-pad" />
      <TextField label="Address" value={String(settings.address ?? '')} onChangeText={(v) => update('address', v)} placeholder="City, State" multiline />
      <TextField label="Website" value={String(settings.website ?? '')} onChangeText={(v) => update('website', v)} placeholder="https://yourcompany.com" autoCapitalize="none" />

      <Text style={styles.sectionTitle}>Social Links</Text>
      {['instagram', 'facebook', 'twitter', 'linkedin', 'youtube'].map((k) => (
        <TextField
          key={k}
          label={k.charAt(0).toUpperCase() + k.slice(1)}
          value={String((settings.social_links as Record<string, string>)?.[k] ?? '')}
          onChangeText={(v) => updateSocial(k, v)}
          placeholder="https://…"
          autoCapitalize="none"
        />
      ))}

      <Text style={styles.sectionTitle}>Currency</Text>
      <OptionPicker
        label="Currency"
        options={CURRENCIES.map((c) => `${c.code} (${c.symbol})`)}
        value={String(settings.currency ?? 'INR') + ' (' + String(settings.currency_symbol ?? '₹') + ')'}
        onChange={(v) => {
          const match = v.match(/^([A-Z]{3})/);
          if (match) {
            const code = match[1];
            const curr = CURRENCIES.find((c) => c.code === code);
            if (curr) {
              update('currency', code);
              update('currency_symbol', curr.symbol);
            }
          }
        }}
      />

      <Text style={styles.sectionTitle}>Public Profile</Text>
      <ToggleRow
        label="Enable public portfolio"
        description="Allow visitors to view published projects via share links"
        value={Boolean(settings.public_portfolio_enabled)}
        onChange={(v) => update('public_portfolio_enabled', v)}
      />
      <ToggleRow
        label="Show email publicly"
        description="Display company email on the public portfolio page"
        value={Boolean(settings.public_show_email)}
        onChange={(v) => update('public_show_email', v)}
      />
      <ToggleRow
        label="Show phone publicly"
        description="Display company phone on the public portfolio page"
        value={Boolean(settings.public_show_phone)}
        onChange={(v) => update('public_show_phone', v)}
      />
      <ToggleRow
        label="Show address publicly"
        description="Display company address on the public portfolio page"
        value={Boolean(settings.public_show_address)}
        onChange={(v) => update('public_show_address', v)}
      />
      <ToggleRow
        label="Enable enquiry form"
        description="Allow public visitors to submit enquiries"
        value={Boolean(settings.enquiry_form_enabled)}
        onChange={(v) => update('enquiry_form_enabled', v)}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title="Save Changes" onPress={handleSave} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
  logo: { width: 120, height: 120, borderRadius: 20, alignSelf: 'center', marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
});
