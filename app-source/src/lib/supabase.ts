import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://nhlrntwlsbthxsquiodx.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_ZOauOMPERI0_CXQPO6gMSA_Y5s4z09y';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
