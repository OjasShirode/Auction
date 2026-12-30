import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const STORAGE_BUCKET = 'player-images';
const LS_CONFIG_KEY = 'auction_desk_supabase_config_v1';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'local';
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  if (envUrl && envKey && !envUrl.includes('YOUR_PROJECT_REF')) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  try {
    const raw = localStorage.getItem(LS_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { url?: string; anonKey?: string };
      if (parsed.url?.trim() && parsed.anonKey?.trim()) {
        return {
          url: parsed.url.trim(),
          anonKey: parsed.anonKey.trim(),
          source: 'local',
        };
      }
    }
  } catch {
    // ignore malformed localStorage
  }

  return null;
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature: string | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    cachedClient = null;
    cachedSignature = null;
    return null;
  }

  const signature = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: false },
  });
  cachedSignature = signature;
  return cachedClient;
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem(
    LS_CONFIG_KEY,
    JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() })
  );
  cachedClient = null;
  cachedSignature = null;
}

export function clearSupabaseConfig(): void {
  localStorage.removeItem(LS_CONFIG_KEY);
  cachedClient = null;
  cachedSignature = null;
}

export async function testSupabaseConnection(
  url: string,
  anonKey: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const cleanUrl = url.trim().replace(/\/+$/, '');
    const client = createClient(cleanUrl, anonKey.trim(), {
      auth: { persistSession: false },
    });

    const { error: setsErr } = await client
      .from('auction_sets')
      .select('id')
      .limit(1);
    if (setsErr) {
      return {
        ok: false,
        message: `Connected, but table "auction_sets" failed: ${setsErr.message}. Run schema.sql in Supabase SQL Editor.`,
      };
    }

    const { error: playersErr } = await client
      .from('players')
      .select('id')
      .limit(1);
    if (playersErr) {
      return {
        ok: false,
        message: `Connected, but table "players" failed: ${playersErr.message}. Run schema.sql in Supabase SQL Editor.`,
      };
    }

    return { ok: true, message: 'Connected! Tables "auction_sets" and "players" are ready.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Unable to reach Supabase project.',
    };
  }
}
