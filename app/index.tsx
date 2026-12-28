import React, { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '../hooks/useAuth';
import { Loading } from '../components/ui/Loading';
import { isSupabaseConfigured } from '../lib/supabase';
import { EmptyState } from '../components/ui/EmptyState';

export default function Index() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, loading, segments, router]);

  if (!isSupabaseConfigured()) {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        title="Database not connected"
        message="Add your Supabase URL and key to the .env file (see .env.example), then restart the app. Follow docs/SETUP.md for step-by-step instructions."
      />
    );
  }

  return <Loading message="Opening SanwariyaStudio…" />;
}
