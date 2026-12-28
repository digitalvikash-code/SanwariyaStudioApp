import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { setCurrency } from '../lib/format';
import type { CompanySettings } from '../types';

export function useCompanySettings() {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('company_settings').select('*').eq('id', 1).maybeSingle();
    if (data) {
      setSettings(data as CompanySettings);
      setCurrency(data.currency, data.currency_symbol);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { settings, loading, refresh };
}
