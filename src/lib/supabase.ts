import { createClient, SupabaseClient, Session } from '@supabase/supabase-js';
import { Trip, ClosetItem, ClosetCollection, FieldGuideSpot } from '../types';

const DEFAULT_URL = 'https://oaqzbymmhusbhvscfcrp.supabase.co';
const DEFAULT_KEY = 'sb_publishable_Y8hY9if-e5PdwcmCKALzsQ_bzUpYVHp';

const getEnvOrStorage = (key: string, storageKey: string, defaultValue: string): string => {
  const envVal = (import.meta.env as unknown as Record<string, string | undefined>)[key];
  return envVal || localStorage.getItem(storageKey) || defaultValue;
};

export const getSupabaseConfig = () => {
  const url = getEnvOrStorage('VITE_SUPABASE_URL', 'archival_supabase_url', DEFAULT_URL);
  const anonKey = getEnvOrStorage('VITE_SUPABASE_ANON_KEY', 'archival_supabase_anon_key', DEFAULT_KEY);
  return { url, anonKey, isConfigured: Boolean(url && anonKey) };
};

let supabaseInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;
  if (!supabaseInstance) {
    supabaseInstance = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseInstance;
};

export const setSupabaseConfig = (url: string, anonKey: string) => {
  localStorage.setItem('archival_supabase_url', url);
  localStorage.setItem('archival_supabase_anon_key', anonKey);
  supabaseInstance = url && anonKey ? createClient(url, anonKey) : null;
};

// --- AUTH ---

export const getAuthSession = async (): Promise<Session | null> => {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session;
};

export const signInWithEmailPassword = async (
  email: string,
  password: string
): Promise<{ session: Session | null; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) return { session: null, error: 'Supabase client is not configured.' };
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) return { session: null, error: error.message };
  return { session: data.session };
};

export const signOutSupabase = async (): Promise<void> => {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
};

export const onAuthStateChange = (
  callback: (session: Session | null) => void
): (() => void) => {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => {
    data.subscription.unsubscribe();
  };
};

const getAuthenticatedClient = async (): Promise<SupabaseClient | null> => {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error || !data.session) return null;
  return client;
};

// --- SQL SETUP FOR ARCHIVAL SUPABASE PROJECT ---

export const SQL_TRAVEL_TABLE_SETUP = `-- Run once in your Archival Supabase SQL Editor.
-- Replace <YOUR-USER-UUID> with your Supabase Auth user UUID (Authentication -> Users).

create table if not exists public.travel_trips (
  id text primary key,
  catalog_number text,
  title text not null,
  subtitle text,
  destinations text[] default '{}',
  start_date text not null,
  end_date text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at bigint,
  updated_at bigint
);

alter table public.travel_trips enable row level security;

drop policy if exists "Allow Owner All on travel_trips" on public.travel_trips;
create policy "Allow Owner All on travel_trips"
on public.travel_trips for all
to authenticated
using (auth.uid() = '<YOUR-USER-UUID>')
with check (auth.uid() = '<YOUR-USER-UUID>');`;

// --- TRAVEL TRIPS SYNC ---

export const fetchSupabaseTrips = async (): Promise<Trip[] | null> => {
  const client = await getAuthenticatedClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('travel_trips')
      .select('*')
      .order('start_date', { ascending: false });
    if (error || !data) return null;

    return data.map((row) => {
      const payload = (row.payload || {}) as Partial<Trip>;
      return {
        ...payload,
        id: row.id,
        catalogNumber: row.catalog_number || payload.catalogNumber || 'ARC-TRV-001',
        title: row.title || payload.title || 'Untitled Trip',
        subtitle: row.subtitle || payload.subtitle,
        destinations: row.destinations || payload.destinations || [],
        startDate: row.start_date || payload.startDate || '',
        endDate: row.end_date || payload.endDate || '',
        practicalInfo: payload.practicalInfo || {},
        flights: payload.flights || [],
        accommodations: payload.accommodations || [],
        transport: payload.transport || [],
        scheduleItems: payload.scheduleItems || [],
        packedGarments: payload.packedGarments || [],
        linkedCapsuleIds: payload.linkedCapsuleIds || [],
        packedEssentials: payload.packedEssentials || [],
        pinnedSpotIds: payload.pinnedSpotIds || [],
        visitedSpotIds: payload.visitedSpotIds || [],
        customPlaces: payload.customPlaces || [],
        todos: payload.todos || [],
        documents: payload.documents || [],
        reflection: payload.reflection || {},
        createdAt: Number(row.created_at) || payload.createdAt || Date.now(),
        updatedAt: Number(row.updated_at) || payload.updatedAt || Date.now(),
      };
    });
  } catch {
    return null;
  }
};

export const syncTripToSupabase = async (trip: Trip): Promise<boolean> => {
  const client = await getAuthenticatedClient();
  if (!client) return false;
  try {
    const row = {
      id: trip.id,
      catalog_number: trip.catalogNumber,
      title: trip.title,
      subtitle: trip.subtitle || null,
      destinations: trip.destinations,
      start_date: trip.startDate,
      end_date: trip.endDate,
      payload: trip,
      created_at: trip.createdAt,
      updated_at: trip.updatedAt,
    };
    const { error } = await client.from('travel_trips').upsert(row, { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
};

export const deleteTripFromSupabase = async (id: string): Promise<boolean> => {
  const client = await getAuthenticatedClient();
  if (!client) return false;
  try {
    const { error } = await client.from('travel_trips').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
};

// --- READ-ONLY CROSS-APP FETCHERS (closet-app & field-guide) ---

export const fetchClosetItems = async (): Promise<ClosetItem[] | null> => {
  const client = await getAuthenticatedClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('closet_items')
      .select('id,catalog_number,name,category,designer,color,seasons,image_url,notes')
      .order('catalog_number', { ascending: true });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      catalogNumber: row.catalog_number || '',
      name: row.name || 'Untitled Garment',
      category: row.category || 'tops',
      designer: row.designer || undefined,
      color: row.color || '',
      seasons: row.seasons || [],
      imageUrl: row.image_url || '',
      notes: row.notes || undefined,
    }));
  } catch {
    return null;
  }
};

export const fetchClosetCollections = async (): Promise<ClosetCollection[] | null> => {
  const client = await getAuthenticatedClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('closet_collections')
      .select('id,title,subtitle,item_ids')
      .order('updated_at', { ascending: false });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      title: row.title || 'Untitled Capsule',
      subtitle: row.subtitle || undefined,
      itemIds: row.item_ids || [],
    }));
  } catch {
    return null;
  }
};

export const upsertClosetCollection = async (collection: {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  itemIds: string[];
}): Promise<{ ok: boolean; error?: string }> => {
  const client = await getAuthenticatedClient();
  if (!client) {
    return { ok: false, error: 'Sign in to Archival Supabase first.' };
  }
  try {
    const now = Date.now();
    const row = {
      id: collection.id,
      title: collection.title,
      subtitle: collection.subtitle || null,
      description: collection.description || null,
      item_ids: collection.itemIds,
      created_at: now,
      updated_at: now,
    };
    const { error } = await client
      .from('closet_collections')
      .upsert(row, { onConflict: 'id' });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save capsule' };
  }
};

const SPOT_SELECT_COLUMNS =
  'id,name,city,neighborhood,category,status,favorite,lat,lng,hours,notes,photo_url';

export const fetchFieldGuideSpots = async (
  cities?: string[]
): Promise<FieldGuideSpot[] | null> => {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const cleanedCities = Array.from(
      new Set((cities || []).map((c) => c.trim()).filter(Boolean))
    );

    const allRows: Record<string, unknown>[] = [];
    let page = 0;
    const pageSize = 1000;
    let hasMore = true;

    while (hasMore) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      let query = client
        .from('spots')
        .select(SPOT_SELECT_COLUMNS)
        .order('name', { ascending: true });

      if (cleanedCities.length > 0) {
        query = query.in('city', cleanedCities);
      }

      const { data, error } = await query.range(from, to);

      if (error || !data) {
        if (page === 0) return null;
        break;
      }
      allRows.push(...data);
      if (data.length < pageSize) {
        hasMore = false;
      } else {
        page++;
      }
    }

    return allRows.map((row) => ({
      id: String(row.id || ''),
      name: String(row.name || ''),
      city: String(row.city || ''),
      neighborhood: String(row.neighborhood || ''),
      category: String(row.category || 'other'),
      status: String(row.status || 'wishlist'),
      favorite: Boolean(row.favorite),
      lat: typeof row.lat === 'number' ? row.lat : row.lat ? Number(row.lat) : undefined,
      lng: typeof row.lng === 'number' ? row.lng : row.lng ? Number(row.lng) : undefined,
      hours: String(row.hours || ''),
      notes: String(row.notes || ''),
      photoUrl: String(row.photo_url || ''),
    }));
  } catch {
    return null;
  }
};
