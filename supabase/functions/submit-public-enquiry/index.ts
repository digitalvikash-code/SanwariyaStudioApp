// SanwariyaStudio — Public enquiry submission endpoint.
// Deploy via: supabase functions deploy submit-public-enquiry
// Uses Edge Runtime.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  // CORS.
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
  }

  try {
    const body = await req.json();
    const { p_name, p_email, p_subject, p_message, p_slug } = body;

    // Validate.
    if (!p_name || typeof p_name !== 'string' || p_name.trim().length === 0 || p_name.length > 200) {
      return new Response(JSON.stringify({ error: 'Invalid name' }), { status: 400, headers });
    }
    if (!p_email || typeof p_email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p_email)) {
      return new Response(JSON.stringify({ error: 'Invalid email' }), { status: 400, headers });
    }
    if (!p_message || typeof p_message !== 'string' || p_message.trim().length === 0 || p_message.length > 2000) {
      return new Response(JSON.stringify({ error: 'Invalid message' }), { status: 400, headers });
    }

    // Rate limit: max 3 enquiries per hour from the same email.
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
    const { count } = await supabaseClient
      .from('enquiries')
      .select('id', { count: 'exact', head: true })
      .eq('email', p_email)
      .gt('created_at', oneHourAgo);

    if ((count ?? 0) >= 3) {
      return new Response(JSON.stringify({ error: 'Too many messages. Please try again later.' }), { status: 429, headers });
    }

    // Insert.
    const { data, error } = await supabaseClient.from('enquiries').insert({
      name: p_name.trim(),
      email: p_email.trim(),
      subject: p_subject ? p_subject.trim() : null,
      message: p_message.trim(),
      project_id: p_slug ? (await supabaseClient.from('projects').select('id').eq('public_slug', p_slug).maybeSingle()).data?.id ?? null : null,
      status: 'New',
    }).select().single();

    if (error) {
      return new Response(JSON.stringify({ error: 'Failed to save enquiry' }), { status: 500, headers });
    }

    return new Response(JSON.stringify({ data, success: true }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request' }), { status: 400, headers });
  }
});
