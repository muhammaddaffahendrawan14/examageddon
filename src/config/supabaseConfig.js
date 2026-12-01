/**
 * Supabase Online Leaderboard Configuration.
 * Replace SUPABASE_URL and SUPABASE_ANON_KEY with your project's public credentials.
 * See README.md for the required table schema and Row Level Security policies.
 */
export const SUPABASE_CONFIG = {
  url: '',
  anonKey: '',
  table: 'examageddon_leaderboard'
};

export function isSupabaseConfigured() {
  const url = (SUPABASE_CONFIG.url || '').trim();
  const key = (SUPABASE_CONFIG.anonKey || '').trim();
  if (!url || !key) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
