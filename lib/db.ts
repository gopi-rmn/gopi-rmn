import * as SQLite from 'expo-sqlite';

// Local-first storage: SQLite is the source of truth for a day's work.
// Migrations are idempotent and additive-only — they must never delete a
// stop, matching the rule in Build Bible Chapter 02/05.
//
// Simplification vs. the cloud schema (Chapter 04): a Stop's packages are
// stored inline as a JSON column rather than a normalized `packages` table.
// The in-memory Stop/Package shape is unchanged (lib/types.ts) — only the
// on-device serialization is flattened, since a single row read/write per
// stop is what a driver's write-on-every-tap flow needs.

const DB_NAME = 'routepilot.db';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

const SCHEMA_VERSION = 1;

export async function runMigrations() {
  const db = await getDb();
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= SCHEMA_VERSION) return;

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS routes (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      startLabel TEXT, startLat REAL, startLng REAL,
      endLabel TEXT, endLat REAL, endLng REAL,
      preferences TEXT NOT NULL DEFAULT '{}',
      health TEXT NOT NULL DEFAULT '[]',
      summary TEXT,
      optimization TEXT,
      dropStopId TEXT
    );

    CREATE TABLE IF NOT EXISTS stops (
      id TEXT PRIMARY KEY NOT NULL,
      routeId TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      address TEXT NOT NULL,
      town TEXT NOT NULL DEFAULT '',
      postal TEXT NOT NULL DEFAULT '',
      province TEXT,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      placeId TEXT,
      formattedAddress TEXT,
      addressVerification TEXT DEFAULT 'manual',
      kind TEXT NOT NULL DEFAULT 'delivery',
      linkedDeliveryStopId TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      failureReason TEXT,
      arrivedAt TEXT,
      completedAt TEXT,
      windowStart TEXT, windowEnd TEXT,
      unit TEXT, alias TEXT, phone TEXT, note TEXT,
      priority TEXT DEFAULT 'normal',
      zoneId TEXT, positionId TEXT,
      customColor TEXT,
      serviceTimeMin INTEGER,
      recurringWeekdays TEXT,
      addedMidRoute INTEGER NOT NULL DEFAULT 0,
      proofPhoto TEXT,
      proofSignature TEXT,
      packages TEXT NOT NULL DEFAULT '[]',
      clientUpdatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS stops_route_seq_idx ON stops (routeId, seq);

    CREATE TABLE IF NOT EXISTS delivery_zones (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL, colour TEXT NOT NULL, label TEXT NOT NULL,
      basis TEXT NOT NULL DEFAULT 'manual', match TEXT
    );

    CREATE TABLE IF NOT EXISTS vehicle_positions (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL, colour TEXT NOT NULL, label TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS organizer_templates (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL, groupBy TEXT NOT NULL, createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS queue (
      id TEXT PRIMARY KEY NOT NULL,
      createdAt TEXT NOT NULL,
      kind TEXT NOT NULL,
      routeId TEXT NOT NULL, stopId TEXT NOT NULL,
      payload TEXT,
      tries INTEGER NOT NULL DEFAULT 0,
      lastError TEXT
    );

    CREATE TABLE IF NOT EXISTS proof_uploads (
      id TEXT PRIMARY KEY NOT NULL,
      routeId TEXT NOT NULL, stopId TEXT NOT NULL,
      kind TEXT NOT NULL,
      fileName TEXT NOT NULL, sizeKb INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      progress INTEGER NOT NULL DEFAULT 0,
      error TEXT, uploadedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY NOT NULL,
      routeId TEXT NOT NULL, stopId TEXT,
      addressKey TEXT, placeId TEXT,
      kind TEXT NOT NULL, at TEXT NOT NULL, weekday INTEGER NOT NULL,
      seqAtEvent INTEGER, seqBefore INTEGER, seqAfter INTEGER,
      dwellMs INTEGER, followedOptimizedOrder INTEGER
    );

    CREATE TABLE IF NOT EXISTS recurring_stops (
      id TEXT PRIMARY KEY NOT NULL,
      addressKey TEXT NOT NULL, address TEXT NOT NULL,
      town TEXT, postal TEXT, province TEXT,
      lat REAL NOT NULL, lng REAL NOT NULL, placeId TEXT,
      weekdays TEXT NOT NULL DEFAULT '[]',
      packageCount INTEGER NOT NULL DEFAULT 1,
      serviceTimeMin INTEGER NOT NULL DEFAULT 5,
      alias TEXT, note TEXT,
      paused INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      dismissedOn TEXT
    );

    CREATE TABLE IF NOT EXISTS location_pings (
      id TEXT PRIMARY KEY NOT NULL,
      at TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL,
      accuracyM REAL, source TEXT NOT NULL DEFAULT 'foreground_web'
    );
  `);

  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

/** A stop row loaded with no `kind` is treated as `delivery` — the one
 *  migration rule the build bible calls out explicitly, kept here so it
 *  applies uniformly wherever rows are read back into the app shape. */
export function normalizeStopKind<T extends { kind?: string | null }>(row: T): T & { kind: string } {
  return { ...row, kind: row.kind || 'delivery' };
}
