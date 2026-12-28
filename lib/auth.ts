import { supabase } from './supabase';

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

export async function signOut() {
  return supabase.auth.signOut();
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function updatePassword(newPassword: string) {
  return supabase.auth.updateUser({ password: newPassword });
}

/** Log an admin action to activity_logs (best-effort, never throws). */
export async function logActivity(action: string, details?: string) {
  try {
    await supabase.from('activity_logs').insert({ action, details: details ?? null });
  } catch {
    /* best-effort only */
  }
}
