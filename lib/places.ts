import { getSupabase, isSupabaseConfigured } from './supabase';
import type { AddressVerification, Coord } from './types';

export interface PlaceSuggestion {
  placeId: string;
  label: string;
  secondary: string;
}

export interface PlaceDetails {
  label: string;
  town: string;
  province: string;
  postal: string;
  coord: Coord;
  formattedAddress: string;
}

/** Live, Canada-wide address search via the `places-search` Edge Function.
 * Returns [] (never throws) whenever Supabase isn't configured yet — the
 * New Route wizard falls back to manual entry in that case, per the
 * honest-states rule. */
export async function searchAddress(query: string, near?: Coord): Promise<PlaceSuggestion[]> {
  if (!isSupabaseConfigured() || query.trim().length < 3) return [];
  const supabase = getSupabase()!;
  const { data, error } = await supabase.functions.invoke('places-search', { body: { query, near } });
  if (error || !data?.results) return [];
  return data.results as PlaceSuggestion[];
}

export async function getPlaceDetails(placeId: string): Promise<(PlaceDetails & { verification: AddressVerification }) | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = getSupabase()!;
  const { data, error } = await supabase.functions.invoke('place-details', { body: { placeId } });
  if (error || !data?.coord) return null;
  return { ...(data as PlaceDetails), verification: 'verified' };
}
