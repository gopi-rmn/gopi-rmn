import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Cloud is a sync target, never a dependency for the day's work (Build
// Bible Chapter 04 §1). Every screen must work identically whether or not
// these env vars are set — check isSupabaseConfigured() before calling
// anything here, never assume `supabase` is non-null.
//
// Set these in a .env (see .env.example) or as EAS environment variables
// once you have a Supabase project: EXPO_PUBLIC_SUPABASE_URL,
// EXPO_PUBLIC_SUPABASE_ANON_KEY. Both are safe to ship in the client —
// they're the publishable URL + anon key, not a service role secret.

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return !!SUPABASE_URL && !!SUPABASE_ANON_KEY;
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
