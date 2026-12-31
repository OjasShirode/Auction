import { getSupabaseClient, STORAGE_BUCKET } from './supabase';
import {
  formatBasePriceLabel,
  isCountryOverseas,
  type AuctionSet,
  type Player,
  type PlayerFormState,
} from '../types/auction';

const LS_SETS_KEY = 'auction_desk_demo_sets_v1';
const LS_PLAYERS_KEY = 'auction_desk_demo_players_v1';

const DEFAULT_DEMO_SETS: AuctionSet[] = [
  {
    id: 'demo-set-1',
    name: 'Set 1',
    category: 'Batter',
    sort_order: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-set-2',
    name: 'Set 2',
    category: 'Bowler',
    sort_order: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-set-3',
    name: 'Set 3',
    category: 'AR',
    sort_order: 3,
    created_at: new Date().toISOString(),
  },
];

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function parseOptionalInt(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const num = Number.parseInt(trimmed, 10);
  return Number.isFinite(num) ? num : null;
}

function parseOptionalFloat(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? Number(num.toFixed(2)) : null;
}

function readLocalSets(): AuctionSet[] {
  try {
    const raw = localStorage.getItem(LS_SETS_KEY);
    if (!raw) {
      localStorage.setItem(LS_SETS_KEY, JSON.stringify(DEFAULT_DEMO_SETS));
      return DEFAULT_DEMO_SETS;
    }
    return JSON.parse(raw) as AuctionSet[];
  } catch {
    return DEFAULT_DEMO_SETS;
  }
}

function writeLocalSets(sets: AuctionSet[]): void {
  localStorage.setItem(LS_SETS_KEY, JSON.stringify(sets));
}

function readLocalPlayers(): Player[] {
  try {
    const raw = localStorage.getItem(LS_PLAYERS_KEY);
    return raw ? (JSON.parse(raw) as Player[]) : [];
  } catch {
    return [];
  }
}

function writeLocalPlayers(players: Player[]): void {
  localStorage.setItem(LS_PLAYERS_KEY, JSON.stringify(players));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read processed image.'));
    reader.readAsDataURL(blob);
  });
}

function normalizePlayerName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function slugifyFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'player'
  );
}

export async function fetchSets(): Promise<{ sets: AuctionSet[]; mode: 'supabase' | 'local' }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      sets: readLocalSets().sort((a, b) => a.sort_order - b.sort_order),
      mode: 'local',
    };
  }

  const { data, error } = await client
    .from('auction_sets')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return { sets: (data ?? []) as AuctionSet[], mode: 'supabase' };
}

export async function createSet(
  name: string,
  category: string,
  existingSetsCount: number
): Promise<AuctionSet> {
  const cleanName = name.trim();
  const cleanCategory = category.trim() || 'General';
  if (!cleanName) throw new Error('Set name is required.');

  const client = getSupabaseClient();
  if (!client) {
    const sets = readLocalSets();
    const duplicate = sets.some(
      (s) =>
        s.name.toLowerCase() === cleanName.toLowerCase() &&
        s.category.toLowerCase() === cleanCategory.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`"${cleanName} · ${cleanCategory}" already exists.`);
    }
    const newSet: AuctionSet = {
      id: generateId(),
      name: cleanName,
      category: cleanCategory,
      sort_order: existingSetsCount + 1,
      created_at: new Date().toISOString(),
    };
    writeLocalSets([...sets, newSet]);
    return newSet;
  }

  const { data, error } = await client
    .from('auction_sets')
    .insert({
      name: cleanName,
      category: cleanCategory,
      sort_order: existingSetsCount + 1,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`"${cleanName} · ${cleanCategory}" already exists.`);
    }
    throw new Error(error.message);
  }
  return data as AuctionSet;
}

export async function deleteSet(setId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    writeLocalSets(readLocalSets().filter((s) => s.id !== setId));
    writeLocalPlayers(
      readLocalPlayers().map((p) => (p.set_id === setId ? { ...p, set_id: null } : p))
    );
    return;
  }

  const { error } = await client.from('auction_sets').delete().eq('id', setId);
  if (error) throw new Error(error.message);
}

export async function fetchPlayers(): Promise<{ players: Player[]; mode: 'supabase' | 'local' }> {
  const client = getSupabaseClient();
  if (!client) {
    return { players: readLocalPlayers(), mode: 'local' };
  }

  const { data, error } = await client
    .from('players')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return { players: (data ?? []) as Player[], mode: 'supabase' };
}

export async function savePlayer(params: {
  form: PlayerFormState;
  imageBlob: Blob | null;
  imageMimeType?: string;
  editingPlayer: Player | null;
  clearExistingImage?: boolean;
}): Promise<Player> {
  const { form, imageBlob, imageMimeType, editingPlayer, clearExistingImage } = params;
  const cleanName = form.name.trim().replace(/\s+/g, ' ');
  if (!cleanName) throw new Error('Player Name is required.');
  const normalizedName = normalizePlayerName(cleanName);

  const cleanCountry = form.country.trim() || null;

  const payload = {
    name: cleanName,
    set_id: form.set_id.trim() || null,
    role: form.role.trim() || null,
    country: cleanCountry,
    is_overseas: isCountryOverseas(cleanCountry),
    stats_format: form.stats_format || null,
    base_price_lakhs: form.base_price_lakhs ?? null,
    base_price_label: formatBasePriceLabel(form.base_price_lakhs),
    matches: parseOptionalInt(form.matches),
    runs: parseOptionalInt(form.runs),
    strike_rate: parseOptionalFloat(form.strike_rate),
    average: parseOptionalFloat(form.average),
    wickets: parseOptionalInt(form.wickets),
    economy: parseOptionalFloat(form.economy),
    best_bowling: form.best_bowling.trim() || null,
  };

  const client = getSupabaseClient();

  if (!client) {
    const players = readLocalPlayers();
    const duplicate = players.find(
      (p) =>
        p.id !== editingPlayer?.id &&
        normalizePlayerName(p.name) === normalizedName
    );
    if (duplicate) {
      throw new Error(
        `Player "${duplicate.name}" already exists! Duplicate player names are not allowed.`
      );
    }

    let image_url = clearExistingImage ? null : (editingPlayer?.image_url ?? null);
    let image_path = clearExistingImage ? null : (editingPlayer?.image_path ?? null);

    if (imageBlob) {
      image_url = await blobToDataUrl(imageBlob);
      image_path = `local/${slugifyFileName(cleanName)}-${Date.now()}.png`;
    }

    const now = new Date().toISOString();
    if (editingPlayer) {
      const updated: Player = {
        ...editingPlayer,
        ...payload,
        image_url,
        image_path,
        updated_at: now,
      };
      writeLocalPlayers(players.map((p) => (p.id === editingPlayer.id ? updated : p)));
      return updated;
    }

    const created: Player = {
      id: generateId(),
      ...payload,
      image_url,
      image_path,
      created_at: now,
      updated_at: now,
    };
    writeLocalPlayers([created, ...players]);
    return created;
  }

  // Supabase mode: check duplicate name BEFORE uploading image to avoid orphan files
  const { data: existingNames, error: dupCheckErr } = await client
    .from('players')
    .select('id, name');
  if (dupCheckErr) throw new Error(dupCheckErr.message);

  const duplicate = (existingNames ?? []).find(
    (p: { id: string; name: string }) =>
      p.id !== editingPlayer?.id &&
      normalizePlayerName(p.name) === normalizedName
  );
  if (duplicate) {
    throw new Error(
      `Player "${duplicate.name}" already exists! Duplicate player names are not allowed.`
    );
  }

  let image_url = clearExistingImage ? null : (editingPlayer?.image_url ?? null);
  let image_path = clearExistingImage ? null : (editingPlayer?.image_path ?? null);
  const oldPathToRemove =
    editingPlayer?.image_path && (imageBlob || clearExistingImage)
      ? editingPlayer.image_path
      : null;

  if (imageBlob) {
    const ext = imageMimeType === 'image/jpeg' ? 'jpg' : imageMimeType === 'image/webp' ? 'webp' : 'png';
    const filePath = `players/${slugifyFileName(cleanName)}-${Date.now()}.${ext}`;
    const { error: uploadErr } = await client.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, imageBlob, {
        contentType: imageMimeType || 'image/png',
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(
        `Image upload failed: ${uploadErr.message}. Make sure bucket "${STORAGE_BUCKET}" exists (run schema.sql).`
      );
    }

    const { data: pub } = client.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
    image_url = pub.publicUrl;
    image_path = filePath;
  }

  if (editingPlayer) {
    const { data, error } = await client
      .from('players')
      .update({ ...payload, image_url, image_path })
      .eq('id', editingPlayer.id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(
          `Player "${cleanName}" already exists! Duplicate player names are not allowed.`
        );
      }
      throw new Error(error.message);
    }

    if (oldPathToRemove) {
      await client.storage.from(STORAGE_BUCKET).remove([oldPathToRemove]);
    }
    return data as Player;
  }

  const { data, error } = await client
    .from('players')
    .insert({ ...payload, image_url, image_path })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        `Player "${cleanName}" already exists! Duplicate player names are not allowed.`
      );
    }
    throw new Error(error.message);
  }
  return data as Player;
}

export async function deletePlayer(player: Player): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    writeLocalPlayers(readLocalPlayers().filter((p) => p.id !== player.id));
    return;
  }

  const { error } = await client.from('players').delete().eq('id', player.id);
  if (error) throw new Error(error.message);

  if (player.image_path) {
    await client.storage.from(STORAGE_BUCKET).remove([player.image_path]);
  }
}
