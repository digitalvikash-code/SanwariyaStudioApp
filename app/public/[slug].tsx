import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Loading';
import { EmptyState } from '../../components/ui/EmptyState';
import { supabase } from '../../lib/supabase';
import { isValidEmail, required } from '../../lib/validation';
import { showError, showSuccess } from '../../lib/helpers';
import { colors, fontSize, spacing } from '../../constants/theme';

/**
 * Public share page. Reads ONLY from the public-safe view
 * (public_portfolio_projects) — private columns are never selected.
 * Works on web (for visitors without the app) and inside the app.
 */
export default function PublicProjectScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [project, setProject] = useState<Record<string, unknown> | null>(null);
  const [company, setCompany] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('public_portfolio_projects')
        .select('*')
        .eq('public_slug', slug)
        .maybeSingle();
      if (!data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setProject(data as Record<string, unknown>);
      const { data: companyData } = await supabase.from('public_company_profile').select('*').maybeSingle();
      setCompany((companyData as Record<string, unknown>) ?? null);
      setLoading(false);
    })();
  }, [slug]);

  async function submitEnquiry() {
    setFormError(null);
    const nameErr = required(name, 'Name');
    const emailErr = required(email, 'Email') ?? (!isValidEmail(email) ? 'Enter a valid email address.' : null);
    const msgErr = required(message, 'Message');
    if (nameErr || emailErr || msgErr) {
      setFormError(nameErr ?? emailErr ?? msgErr);
      return;
    }
    setSending(true);
    // Security-definer RPC validates input and enforces rate limiting server-side.
    const { error } = await supabase.rpc('submit_public_enquiry', {
      p_name: name.trim(),
      p_email: email.trim(),
      p_subject: subject.trim() || null,
      p_message: message.trim(),
      p_slug: slug,
    });
    setSending(false);
    if (error) {
      showError(error.message.includes('rate') ? 'Too many messages. Please try again later.' : 'Could not send your enquiry. Please try again.');
      return;
    }
    showSuccess('Thank you! Your enquiry has been sent.');
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  }

  if (loading) return <Loading message="Loading…" />;

  if (notFound || !project) {
    return (
      <Screen>
        <EmptyState
          icon="globe-outline"
          title="Project not available"
          message="This project is not published, or the link is incorrect."
        />
      </Screen>
    );
  }

  const title = (project.public_title as string) ?? (project.name as string);
  const description = (project.public_description as string) ?? (project.description as string) ?? '';
  const cover = project.cover_image_url as string | null;
  const enquiryEnabled = company?.enquiry_form_enabled !== false;

  return (
    <Screen>
      {cover ? <Image source={{ uri: cover }} style={styles.cover} resizeMode="cover" /> : null}
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}

      {company ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>About {String(company.company_name ?? 'Us')}</Text>
          {company.description ? <Text style={styles.meta}>{String(company.description)}</Text> : null}
          {company.public_show_email && company.email ? <Text style={styles.meta}>{String(company.email)}</Text> : null}
          {company.public_show_phone && company.phone ? <Text style={styles.meta}>{String(company.phone)}</Text> : null}
          {company.public_show_address && company.address ? <Text style={styles.meta}>{String(company.address)}</Text> : null}
        </Card>
      ) : null}

      {enquiryEnabled ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Send an Enquiry</Text>
          <TextField label="Your Name *" value={name} onChangeText={setName} placeholder="Full name" />
          <TextField label="Email *" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
          <TextField label="Subject" value={subject} onChangeText={setSubject} placeholder="What is this about?" />
          <TextField label="Message *" value={message} onChangeText={setMessage} placeholder="Tell us about your project…" multiline />
          {formError ? <Text style={styles.error}>{formError}</Text> : null}
          <Button title="Send Enquiry" onPress={submitEnquiry} loading={sending} />
        </Card>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.footerText}>Shared via SanwariyaStudio</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', height: 220, borderRadius: 16, marginBottom: spacing.lg },
  title: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text },
  description: { fontSize: fontSize.md, color: colors.text, lineHeight: 24, marginTop: spacing.md },
  section: { marginTop: spacing.lg },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 21, marginBottom: 4 },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
  footer: { alignItems: 'center', marginTop: spacing.xxl },
  footerText: { fontSize: fontSize.xs, color: colors.textMuted },
});
