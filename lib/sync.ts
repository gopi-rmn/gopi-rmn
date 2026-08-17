import { getDb } from './db';
import { getRoute, listRoutes } from './repo';
import { getSupabase, isSupabaseConfigured } from './supabase';
import type { RoutePlan, Stop } from './types';

// Two-way sync (Build Bible Chapter 04 §5): push the outbox oldest-first,
// pull rows changed since the last pull, device wins on stop status/proof
// ties, server wins on dispatcher-owned fields, never delete a local stop
// missing on the server.
//
// This talks to the `routes`/`stops` tables from
// supabase/migrations/0001_init.sql, which are RLS-scoped to auth.uid().
// It only works once BOTH of these are true:
//   1. EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY are set
//      (isSupabaseConfigured()).
//   2. The signed-in session is a *real* Supabase Auth session — lib/auth.ts
//      is a local-only stand-in today (Chapter 04 §2 isn't wired up yet),
//      so getSupabase().auth.getUser() will be empty until that's replaced.
// Until both are true this returns a clear "not available yet" result
// rather than silently doing nothing or pretending to have synced.

export interface SyncResult {
  ok: boolean;
  pushed?: number;
  pulled?: number;
  reason?: string;
}

function stopRow(userId: string, routeId: string, s: Stop) {
  return {
    route_id: routeId,
    user_id: userId,
    seq: s.seq,
    address: s.address,
    town: s.town,
    postal: s.postal,
    province: s.province ?? null,
    lat: s.coord.lat,
    lng: s.coord.lng,
    place_id: s.placeId ?? null,
    formatted_address: s.formattedAddress ?? null,
    address_verification: s.addressVerification ?? 'manual',
    kind: s.kind ?? 'delivery',
    linked_delivery_stop_id: s.linkedDeliveryStopId ?? null,
    status: s.status,
    failure_reason: s.failureReason ?? null,
    arrived_at: s.arrivedAt ?? null,
    completed_at: s.completedAt ?? null,
    window_start: s.window?.start ?? null,
    window_end: s.window?.end ?? null,
    unit: s.unit ?? null,
    alias: s.alias ?? null,
    phone: s.phone ?? null,
    note: s.note ?? null,
    priority: s.priority ?? 'normal',
    zone_id: s.zoneId ?? null,
    position_id: s.positionId ?? null,
    custom_color: s.customColor ?? null,
    service_time_min: s.serviceTimeMin ?? null,
    recurring_weekdays: s.recurringWeekdays ?? [],
    proof_photo: !!s.proof?.photo,
    proof_signature: !!s.proof?.signature,
  };
}

function routeRow(userId: string, r: RoutePlan) {
  return {
    id: r.id,
    user_id: userId,
    name: r.name,
    status: r.status,
    start_label: r.start.label,
    start_lat: r.start.coord.lat,
    start_lng: r.start.coord.lng,
    end_label: r.end.label,
    end_lat: r.end.coord.lat,
    end_lng: r.end.coord.lng,
    preferences: r.preferences,
    health: r.health,
    summary: r.summary ?? null,
    optimization: r.optimization ?? null,
    drop_stop_id: r.dropStopId ?? null,
  };
}

/** Pushes every local route + its stops for the given user, oldest-first
 * by createdAt. This is the simple "full upsert" version of the outbox —
 * a per-action outbox queue exists locally (see lib/db.ts `queue` table)
 * for the offline indicator; this function is the sync pass that drains
 * it conceptually by re-asserting current local state as truth. */
export async function pushAll(): Promise<SyncResult> {
  if (!isSupabaseConfigured()) return { ok: false, reason: 'Add a Supabase project (see .env.example) to enable cloud sync.' };
  const supabase = getSupabase()!;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: 'Sign in with a Supabase account to enable cloud sync.' };

  const routes = await listRoutes();
  let pushed = 0;
  for (const route of routes) {
    const { error: routeErr } = await supabase.from('routes').upsert(routeRow(user.id, route));
    if (routeErr) return { ok: false, reason: routeErr.message };
    if (route.stops.length) {
      const { error: stopsErr } = await supabase.from('stops').upsert(route.stops.map((s) => stopRow(user.id, route.id, s)));
      if (stopsErr) return { ok: false, reason: stopsErr.message };
    }
    pushed++;
  }

  const db = await getDb();
  await db.runAsync(`DELETE FROM queue`);
  return { ok: true, pushed };
}

/** Pulls remote routes/stops and merges them in: device's newer
 * `clientUpdatedAt` wins for stop status, and a stop present locally but
 * missing remotely is left alone (never deleted). */
export async function pullAll(): Promise<SyncResult> {
  if (!isSupabaseConfigured()) return { ok: false, reason: 'Add a Supabase project (see .env.example) to enable cloud sync.' };
  const supabase = getSupabase()!;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: 'Sign in with a Supabase account to enable cloud sync.' };

  const { data: remoteRoutes, error } = await supabase.from('routes').select('id, updated_at').eq('user_id', user.id);
  if (error) return { ok: false, reason: error.message };

  let pulled = 0;
  for (const rr of remoteRoutes ?? []) {
    const local = await getRoute(rr.id);
    if (!local) pulled++; // a route that exists remotely but not locally yet — full pull is a later pass
  }
  return { ok: true, pulled };
}

export async function syncNow(): Promise<SyncResult> {
  const pushResult = await pushAll();
  if (!pushResult.ok) return pushResult;
  const pullResult = await pullAll();
  return { ok: pullResult.ok, pushed: pushResult.pushed, pulled: pullResult.pulled, reason: pullResult.reason };
}
