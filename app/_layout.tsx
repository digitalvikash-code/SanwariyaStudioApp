import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../hooks/useAuth';
import { colors } from '../constants/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" backgroundColor={colors.background} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700', fontSize: 16 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="public/[slug]" options={{ headerShown: false }} />
        <Stack.Screen name="projects/index" options={{ title: 'Projects' }} />
        <Stack.Screen name="projects/[id]" options={{ title: 'Project Details' }} />
        <Stack.Screen name="projects/form" options={{ title: 'Project' }} />
        <Stack.Screen name="clients/index" options={{ title: 'Clients' }} />
        <Stack.Screen name="clients/form" options={{ title: 'Client' }} />
        <Stack.Screen name="services/index" options={{ title: 'Services' }} />
        <Stack.Screen name="services/form" options={{ title: 'Service' }} />
        <Stack.Screen name="team/index" options={{ title: 'Team' }} />
        <Stack.Screen name="team/form" options={{ title: 'Team Member' }} />
        <Stack.Screen name="tasks/index" options={{ title: 'Tasks' }} />
        <Stack.Screen name="tasks/form" options={{ title: 'Task' }} />
        <Stack.Screen name="finance/index" options={{ title: 'Finance' }} />
        <Stack.Screen name="finance/form" options={{ title: 'Transaction' }} />
        <Stack.Screen name="invoices/index" options={{ title: 'Invoices' }} />
        <Stack.Screen name="invoices/form" options={{ title: 'Invoice' }} />
        <Stack.Screen name="invoices/[id]" options={{ title: 'Invoice Details' }} />
        <Stack.Screen name="documents/index" options={{ title: 'Documents' }} />
        <Stack.Screen name="notes/index" options={{ title: 'Notes & Ideas' }} />
        <Stack.Screen name="notes/form" options={{ title: 'Note' }} />
        <Stack.Screen name="enquiries/index" options={{ title: 'Enquiries' }} />
        <Stack.Screen name="portfolio/index" options={{ title: 'Public Portfolio' }} />
        <Stack.Screen name="settings/company" options={{ title: 'Company Profile' }} />
        <Stack.Screen name="settings/security" options={{ title: 'Security' }} />
        <Stack.Screen name="settings/data" options={{ title: 'Data Management' }} />
        <Stack.Screen name="settings/activity" options={{ title: 'Activity History' }} />
      </Stack>
    </AuthProvider>
  );
}
