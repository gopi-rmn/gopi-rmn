import { DEFAULT_SERVICE_TIME_MIN, FALLBACK_SPEED_KMH, type Coord, type RoutePlan, type Stop } from './types';

// A minimal version of the "Timeline (derived, never stored)" chapter:
// recomputed on demand from the current stop list, never persisted. This is
// the honest fallback path the build bible documents for when there's no
// road-time matrix — straight-line distance at 32 km/h — used here for every
// leg since the optimizer's real road-time matrix isn't wired up yet.

function haversineKm(a: Coord, b: Coord) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function stopTally(stops: Stop[]) {
  const delivered = stops.filter((s) => s.status === 'delivered').length;
  const failed = stops.filter((s) => s.status === 'failed').length;
  const skipped = stops.filter((s) => s.status === 'skipped').length;
  const pending = stops.filter((s) => s.status === 'pending').length;
  const done = delivered + failed; // locked / attempted
  return { total: stops.length, delivered, failed, skipped, pending, done };
}

/** Estimated finish time for the remaining pending stops, starting from the
 * last completed stop (or the route start). Distance-only fallback — always
 * labelled "estimated" wherever it's shown, per the honest-states rule. */
export function estimateFinish(route: RoutePlan, from = new Date()): Date {
  const pending = route.stops.filter((s) => s.status === 'pending').sort((a, b) => a.seq - b.seq);
  let cursor: Coord = route.start.coord;
  let minutes = 0;
  for (const stop of pending) {
    const km = haversineKm(cursor, stop.coord);
    minutes += (km / FALLBACK_SPEED_KMH) * 60;
    minutes += stop.serviceTimeMin ?? DEFAULT_SERVICE_TIME_MIN;
    cursor = stop.coord;
  }
  return new Date(from.getTime() + minutes * 60000);
}

export function formatTime(d: Date): string {
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function nextPendingStop(route: RoutePlan): Stop | undefined {
  return route.stops.filter((s) => s.status === 'pending').sort((a, b) => a.seq - b.seq)[0];
}
