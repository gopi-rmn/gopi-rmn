import { getDb, normalizeStopKind } from './db';
import {
  DEFAULT_PREFERENCES,
  DEFAULT_POSITIONS,
  DEFAULT_ZONE,
  type Package,
  type RoutePlan,
  type RoutePreferences,
  type Stop,
} from './types';
import { OTTAWA_DEMO_STOPS, OTTAWA_HOME_BASE, buildDemoDeliveries } from './seed';

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function stopToRow(stop: Stop, routeId: string) {
  return {
    $id: stop.id,
    $routeId: routeId,
    $seq: stop.seq,
    $address: stop.address,
    $town: stop.town,
    $postal: stop.postal,
    $province: stop.province ?? null,
    $lat: stop.coord.lat,
    $lng: stop.coord.lng,
    $placeId: stop.placeId ?? null,
    $formattedAddress: stop.formattedAddress ?? null,
    $addressVerification: stop.addressVerification ?? 'manual',
    $kind: stop.kind ?? 'delivery',
    $linkedDeliveryStopId: stop.linkedDeliveryStopId ?? null,
    $status: stop.status,
    $failureReason: stop.failureReason ?? null,
    $arrivedAt: stop.arrivedAt ?? null,
    $completedAt: stop.completedAt ?? null,
    $windowStart: stop.window?.start ?? null,
    $windowEnd: stop.window?.end ?? null,
    $unit: stop.unit ?? null,
    $alias: stop.alias ?? null,
    $phone: stop.phone ?? null,
    $note: stop.note ?? null,
    $priority: stop.priority ?? 'normal',
    $zoneId: stop.zoneId ?? null,
    $positionId: stop.positionId ?? null,
    $customColor: stop.customColor ?? null,
    $serviceTimeMin: stop.serviceTimeMin ?? null,
    $recurringWeekdays: JSON.stringify(stop.recurringWeekdays ?? []),
    $addedMidRoute: stop.addedMidRoute ? 1 : 0,
    $proofPhoto: stop.proof?.photo ?? null,
    $proofSignature: stop.proof?.signature ?? null,
    $packages: JSON.stringify(stop.packages ?? []),
    $clientUpdatedAt: new Date().toISOString(),
  };
}

function rowToStop(row: any): Stop {
  const normalized = normalizeStopKind(row);
  return {
    id: row.id,
    seq: row.seq,
    address: row.address,
    town: row.town,
    postal: row.postal,
    province: row.province ?? undefined,
    coord: { lat: row.lat, lng: row.lng },
    window: row.windowStart ? { start: row.windowStart, end: row.windowEnd } : undefined,
    packages: JSON.parse(row.packages || '[]') as Package[],
    status: row.status,
    failureReason: row.failureReason ?? undefined,
    arrivedAt: row.arrivedAt ?? undefined,
    completedAt: row.completedAt ?? undefined,
    proof:
      row.proofPhoto || row.proofSignature
        ? { photo: row.proofPhoto ?? undefined, signature: row.proofSignature ?? undefined }
        : undefined,
    addressVerification: row.addressVerification ?? undefined,
    placeId: row.placeId ?? undefined,
    formattedAddress: row.formattedAddress ?? undefined,
    note: row.note ?? undefined,
    addedMidRoute: !!row.addedMidRoute,
    unit: row.unit ?? undefined,
    alias: row.alias ?? undefined,
    priority: row.priority ?? undefined,
    zoneId: row.zoneId ?? undefined,
    positionId: row.positionId ?? undefined,
    kind: normalized.kind as Stop['kind'],
    linkedDeliveryStopId: row.linkedDeliveryStopId ?? undefined,
    customColor: row.customColor ?? undefined,
    phone: row.phone ?? undefined,
    serviceTimeMin: row.serviceTimeMin ?? undefined,
    recurringWeekdays: JSON.parse(row.recurringWeekdays || '[]'),
  };
}

export async function saveRoute(route: RoutePlan) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO routes (id, name, createdAt, status, startLabel, startLat, startLng, endLabel, endLat, endLng, preferences, health, summary, optimization, dropStopId)
       VALUES ($id, $name, $createdAt, $status, $startLabel, $startLat, $startLng, $endLabel, $endLat, $endLng, $preferences, $health, $summary, $optimization, $dropStopId)
       ON CONFLICT(id) DO UPDATE SET
         name=excluded.name, status=excluded.status,
         startLabel=excluded.startLabel, startLat=excluded.startLat, startLng=excluded.startLng,
         endLabel=excluded.endLabel, endLat=excluded.endLat, endLng=excluded.endLng,
         preferences=excluded.preferences, health=excluded.health,
         summary=excluded.summary, optimization=excluded.optimization, dropStopId=excluded.dropStopId`,
      {
        $id: route.id,
        $name: route.name,
        $createdAt: route.createdAt,
        $status: route.status,
        $startLabel: route.start?.label ?? null,
        $startLat: route.start?.coord.lat ?? null,
        $startLng: route.start?.coord.lng ?? null,
        $endLabel: route.end?.label ?? null,
        $endLat: route.end?.coord.lat ?? null,
        $endLng: route.end?.coord.lng ?? null,
        $preferences: JSON.stringify(route.preferences),
        $health: JSON.stringify(route.health),
        $summary: route.summary ? JSON.stringify(route.summary) : null,
        $optimization: route.optimization ? JSON.stringify(route.optimization) : null,
        $dropStopId: route.dropStopId ?? null,
      }
    );

    await db.runAsync(`DELETE FROM stops WHERE routeId = $routeId`, { $routeId: route.id });
    for (const stop of route.stops) {
      const r = stopToRow(stop, route.id);
      await db.runAsync(
        `INSERT INTO stops (id, routeId, seq, address, town, postal, province, lat, lng, placeId, formattedAddress,
           addressVerification, kind, linkedDeliveryStopId, status, failureReason, arrivedAt, completedAt,
           windowStart, windowEnd, unit, alias, phone, note, priority, zoneId, positionId, customColor,
           serviceTimeMin, recurringWeekdays, addedMidRoute, proofPhoto, proofSignature, packages, clientUpdatedAt)
         VALUES ($id, $routeId, $seq, $address, $town, $postal, $province, $lat, $lng, $placeId, $formattedAddress,
           $addressVerification, $kind, $linkedDeliveryStopId, $status, $failureReason, $arrivedAt, $completedAt,
           $windowStart, $windowEnd, $unit, $alias, $phone, $note, $priority, $zoneId, $positionId, $customColor,
           $serviceTimeMin, $recurringWeekdays, $addedMidRoute, $proofPhoto, $proofSignature, $packages, $clientUpdatedAt)`,
        r
      );
    }
  });
}

export async function listRoutes(): Promise<RoutePlan[]> {
  const db = await getDb();
  const routeRows = await db.getAllAsync<any>(`SELECT * FROM routes ORDER BY createdAt DESC`);
  const routes: RoutePlan[] = [];
  for (const rr of routeRows) {
    const stopRows = await db.getAllAsync<any>(`SELECT * FROM stops WHERE routeId = ? ORDER BY seq ASC`, [rr.id]);
    routes.push(rowToRoute(rr, stopRows));
  }
  return routes;
}

export async function getRoute(id: string): Promise<RoutePlan | null> {
  const db = await getDb();
  const rr = await db.getFirstAsync<any>(`SELECT * FROM routes WHERE id = ?`, [id]);
  if (!rr) return null;
  const stopRows = await db.getAllAsync<any>(`SELECT * FROM stops WHERE routeId = ? ORDER BY seq ASC`, [id]);
  return rowToRoute(rr, stopRows);
}

function rowToRoute(rr: any, stopRows: any[]): RoutePlan {
  return {
    id: rr.id,
    name: rr.name,
    createdAt: rr.createdAt,
    status: rr.status,
    start: { label: rr.startLabel ?? '', coord: { lat: rr.startLat ?? 0, lng: rr.startLng ?? 0 } },
    end: { label: rr.endLabel ?? '', coord: { lat: rr.endLat ?? 0, lng: rr.endLng ?? 0 } },
    stops: stopRows.map(rowToStop),
    preferences: JSON.parse(rr.preferences || '{}') as RoutePreferences,
    health: JSON.parse(rr.health || '[]'),
    summary: rr.summary ? JSON.parse(rr.summary) : undefined,
    optimization: rr.optimization ? JSON.parse(rr.optimization) : undefined,
    dropStopId: rr.dropStopId ?? undefined,
  };
}

export async function deleteRoute(id: string) {
  const db = await getDb();
  await db.runAsync(`DELETE FROM routes WHERE id = ?`, [id]);
}

/** Marks a stop delivered / failed / skipped and appends the matching
 * offline-queue action, exactly as if the driver had tapped it in Active
 * Delivery. Writes local-first: the caller can call this with zero signal. */
export async function setStopStatus(
  routeId: string,
  stopId: string,
  status: Stop['status'],
  extra?: { failureReason?: string }
) {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE stops SET status = ?, completedAt = ?, failureReason = ?, clientUpdatedAt = ? WHERE id = ? AND routeId = ?`,
    [status, status === 'pending' ? null : now, extra?.failureReason ?? null, now, stopId, routeId]
  );
  await db.runAsync(
    `INSERT INTO queue (id, createdAt, kind, routeId, stopId, payload) VALUES (?, ?, ?, ?, ?, ?)`,
    [newId('q'), now, status === 'pending' ? 'skipped' : status, routeId, stopId, extra ? JSON.stringify(extra) : null]
  );
}

export async function setArrived(routeId: string, stopId: string) {
  const db = await getDb();
  await db.runAsync(`UPDATE stops SET arrivedAt = ?, clientUpdatedAt = ? WHERE id = ? AND routeId = ?`, [
    new Date().toISOString(),
    new Date().toISOString(),
    stopId,
    routeId,
  ]);
}

/** Reverts a status change within the 10s undo window: back to `pending`,
 * clearing completedAt/failureReason while preserving customColor, notes,
 * packages and proof (they were never touched). Also removes the most
 * recent unsynced queue entry for the stop, per the locking/undo rule. */
export async function undoStopStatus(routeId: string, stopId: string) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE stops SET status = 'pending', completedAt = NULL, failureReason = NULL, clientUpdatedAt = ? WHERE id = ? AND routeId = ?`,
    [new Date().toISOString(), stopId, routeId]
  );
  const last = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM queue WHERE routeId = ? AND stopId = ? ORDER BY createdAt DESC LIMIT 1`,
    [routeId, stopId]
  );
  if (last) await db.runAsync(`DELETE FROM queue WHERE id = ?`, [last.id]);
}

export async function pendingQueueCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) as n FROM queue`);
  return row?.n ?? 0;
}

export async function listZones(): Promise<{ id: string; name: string; colour: string; label: string }[]> {
  const db = await getDb();
  return db.getAllAsync(`SELECT id, name, colour, label FROM delivery_zones`);
}

export async function listPositions(): Promise<{ id: string; name: string; colour: string; label: string }[]> {
  const db = await getDb();
  return db.getAllAsync(`SELECT id, name, colour, label FROM vehicle_positions`);
}

/** Bulk-assigns Zone, Vehicle Position, and/or stop colour to a set of
 * stops in one pass — the Organize screen's multi-select action (Build
 * Bible Chapter 01 §7 / Chapter 03 §10). Zone and Position never overwrite
 * each other; pass only the fields you want changed. */
export async function bulkAssignStops(
  stopIds: string[],
  fields: { zoneId?: string; positionId?: string; customColor?: string | null }
) {
  if (stopIds.length === 0) return;
  const db = await getDb();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const id of stopIds) {
      if (fields.zoneId !== undefined) {
        await db.runAsync(`UPDATE stops SET zoneId = ?, clientUpdatedAt = ? WHERE id = ?`, [fields.zoneId, now, id]);
      }
      if (fields.positionId !== undefined) {
        await db.runAsync(`UPDATE stops SET positionId = ?, clientUpdatedAt = ? WHERE id = ?`, [fields.positionId, now, id]);
      }
      if (fields.customColor !== undefined) {
        await db.runAsync(`UPDATE stops SET customColor = ?, clientUpdatedAt = ? WHERE id = ?`, [fields.customColor, now, id]);
      }
    }
  });
}

export async function ensureDefaultOrg() {
  const db = await getDb();
  const zoneCount = (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) as n FROM delivery_zones`))?.n ?? 0;
  if (zoneCount === 0) {
    await db.runAsync(`INSERT INTO delivery_zones (id, name, colour, label, basis, match) VALUES (?, ?, ?, ?, ?, ?)`, [
      DEFAULT_ZONE.id,
      DEFAULT_ZONE.name,
      DEFAULT_ZONE.colour,
      DEFAULT_ZONE.label,
      DEFAULT_ZONE.basis,
      null,
    ]);
    const zoneNames = Array.from(new Set(OTTAWA_DEMO_STOPS.map((s) => s.zoneLabel)));
    const palette = ['blue', 'amber', 'green', 'violet', 'slate', 'red'] as const;
    for (let i = 0; i < zoneNames.length; i++) {
      await db.runAsync(`INSERT INTO delivery_zones (id, name, colour, label, basis, match) VALUES (?, ?, ?, ?, ?, ?)`, [
        `zone_${i}`,
        zoneNames[i]!,
        palette[i % palette.length],
        zoneNames[i]!.slice(0, 3).toUpperCase(),
        'manual',
        null,
      ]);
    }
  }
  const posCount = (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) as n FROM vehicle_positions`))?.n ?? 0;
  if (posCount === 0) {
    for (const p of DEFAULT_POSITIONS) {
      await db.runAsync(`INSERT INTO vehicle_positions (id, name, colour, label) VALUES (?, ?, ?, ?)`, [
        p.id,
        p.name,
        p.colour,
        p.label,
      ]);
    }
  }
}

/** Loads the Ottawa demo route (24 stops, one pickup→delivery link, one
 * multi-package address) if it doesn't already exist. Returns its id. */
export async function seedDemoRoute(): Promise<string> {
  await ensureDefaultOrg();
  const db = await getDb();
  const existing = await db.getFirstAsync<{ id: string }>(`SELECT id FROM routes WHERE id = 'demo_ottawa_run'`);
  if (existing) return existing.id;

  const deliveries = buildDemoDeliveries();
  const zoneRows = await db.getAllAsync<{ id: string; name: string }>(`SELECT id, name FROM delivery_zones`);
  const zoneByName = new Map(zoneRows.map((z) => [z.name, z.id]));

  const stops: Stop[] = deliveries.map((d, i) => {
    const seed = OTTAWA_DEMO_STOPS[i]!;
    const packages = (d as any).__packages as Package[];
    return {
      id: d.id,
      seq: i + 1,
      address: d.address,
      town: d.town,
      postal: d.postal,
      coord: d.coord,
      packages,
      status: i < 18 ? 'delivered' : i === 21 ? 'failed' : i === 22 ? 'skipped' : 'pending',
      completedAt: i < 18 ? new Date(Date.now() - (24 - i) * 9 * 60000).toISOString() : undefined,
      failureReason: i === 21 ? 'Access blocked' : undefined,
      addressVerification: d.addressVerification,
      alias: d.alias,
      kind: d.kind,
      linkedDeliveryStopId: d.linkedDeliveryId,
      zoneId: zoneByName.get(seed.zoneLabel ?? '') ?? DEFAULT_ZONE.id,
      customColor: undefined,
      priority: 'normal',
    };
  });

  const route: RoutePlan = {
    id: 'demo_ottawa_run',
    name: 'Ottawa run',
    createdAt: new Date().toISOString(),
    status: 'in_progress',
    start: OTTAWA_HOME_BASE,
    end: OTTAWA_HOME_BASE,
    stops,
    preferences: { ...DEFAULT_PREFERENCES },
    health: [
      { id: 'h1', severity: 'warning', message: '3 stops outside their time window' },
      { id: 'h2', severity: 'warning', message: '1 address needs review' },
    ],
    optimization: {
      matrixSource: 'google_routes_matrix',
      validCount: stops.length,
      unresolved: [],
      duplicatesConsolidated: 0,
      originalKm: 90.5,
      originalMin: 342,
      optimizedKm: 78.4,
      optimizedMin: 312,
      improvementPasses: 4,
      keptOriginal: false,
      violations: [],
      computedAt: new Date().toISOString(),
      pickupPrecedenceViolations: 0,
    },
  };

  await saveRoute(route);
  return route.id;
}
