import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { signIn } from '../../lib/auth';
import { isValidEmail, required } from '../../lib/validation';
import { colors, fontSize, spacing } from '../../constants/theme';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    setError(null);
    const emailErr = required(email, 'Email') ?? (!isValidEmail(email) ? 'Enter a valid email address.' : null);
    const passErr = required(password, 'Password');
    if (emailErr || passErr) {
      setError(emailErr ?? passErr);
      return;
    }
    setBusy(true);
    const { error: signInError } = await signIn(email, password);
    setBusy(false);
    if (signInError) {
      setError('Invalid email or password. Please try again.');
      return;
    }
    router.replace('/(tabs)');
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.logo}>S</Text>
        <Text style={styles.title}>SanwariyaStudio</Text>
        <Text style={styles.subtitle}>Private business workspace</Text>
      </View>

      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="admin@yourcompany.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          onSubmitEditing={handleLogin}
          returnKeyType="done"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title="Sign In" onPress={handleLogin} loading={busy} />
        <Text style={styles.note}>
          Only the pre-created administrator account can sign in. Public registration is disabled.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginTop: spacing.xxl, marginBottom: spacing.xxl },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.primary,
    color: colors.primaryText,
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
    lineHeight: 64,
  },
  title: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text, marginTop: spacing.lg },
  subtitle: { fontSize: fontSize.md, color: colors.textSecondary, marginTop: spacing.xs },
  form: { marginTop: spacing.md },
  error: { fontSize: fontSize.sm, color: colors.error, marginBottom: spacing.md },
  note: { fontSize: fontSize.sm, color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg, lineHeight: 20 },
});
