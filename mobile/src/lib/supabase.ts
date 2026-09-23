import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://odrqlobwgblgivwdylja.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_q0T8oqKou9OkkHhPpHLYMA_ztW8PAAy';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});