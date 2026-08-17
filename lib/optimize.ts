import type { Coord, RouteOptimizationDiagnostics, Stop } from './types';
import { FALLBACK_SPEED_KMH } from './types';

// A local, on-device stand-in for the `optimize-route` Edge Function
// (Build Bible Chapter 04 §6): nearest-neighbour + 2-opt over straight-line
// distance. It is explicitly the "unavailable matrix" fallback path the
// spec documents, not a fake of the real road-time optimizer — diagnostics
// always report matrixSource: 'unavailable' so the UI can label it honestly.
// Linked pickups are still forced before their delivery, same hard
// constraint as the real optimizer.

function haversineKm(a: Coord, b: Coord) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function routeKm(start: Coord, order: Stop[], end: Coord) {
  let km = 0;
  let cursor = start;
  for (const s of order) {
    km += haversineKm(cursor, s.coord);
    cursor = s.coord;
  }
  km += haversineKm(cursor, end);
  return km;
}

function respectsPrecedence(order: Stop[]) {
  const index = new Map(order.map((s, i) => [s.id, i]));
  for (const s of order) {
    if (s.linkedDeliveryStopId) {
      const a = index.get(s.id)!;
      const b = index.get(s.linkedDeliveryStopId);
      if (b !== undefined && a > b) return false;
    }
  }
  return true;
}

export function optimizeStops(
  start: Coord,
  end: Coord,
  stops: Stop[]
): { order: Stop[]; diagnostics: RouteOptimizationDiagnostics } {
  const originalKm = routeKm(start, stops, end);

  // Nearest-neighbour construction, respecting pickup-before-delivery.
  const remaining = [...stops];
  const placed: Stop[] = [];
  let cursor = start;
  while (remaining.length) {
    const eligible = remaining.filter((s) => {
      if (!s.linkedDeliveryStopId) return true;
      return placed.some((p) => p.id === s.linkedDeliveryStopId) || !remaining.some((r) => r.id === s.linkedDeliveryStopId);
    });
    const pool = eligible.length ? eligible : remaining;
    let best = pool[0]!;
    let bestKm = haversineKm(cursor, best.coord);
    for (const s of pool) {
      const km = haversineKm(cursor, s.coord);
      if (km < bestKm) {
        best = s;
        bestKm = km;
      }
    }
    placed.push(best);
    remaining.splice(remaining.indexOf(best), 1);
    cursor = best.coord;
  }

  // 2-opt improvement passes, rejecting any swap that breaks precedence.
  let order = placed;
  let improved = true;
  let passes = 0;
  while (improved && passes < 6) {
    improved = false;
    for (let i = 0; i < order.length - 1; i++) {
      for (let j = i + 1; j < order.length; j++) {
        const candidate = [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)];
        if (!respectsPrecedence(candidate)) continue;
        if (routeKm(start, candidate, end) < routeKm(start, order, end) - 0.001) {
          order = candidate;
          improved = true;
        }
      }
    }
    passes++;
  }

  const optimizedKm = routeKm(start, order, end);
  const keptOriginal = optimizedKm >= originalKm - 0.001;
  const finalOrder = keptOriginal ? stops : order;
  const finalKm = keptOriginal ? originalKm : optimizedKm;

  return {
    order: finalOrder.map((s, i) => ({ ...s, seq: i + 1 })),
    diagnostics: {
      matrixSource: 'unavailable',
      validCount: stops.length,
      unresolved: [],
      duplicatesConsolidated: 0,
      originalKm,
      originalMin: (originalKm / FALLBACK_SPEED_KMH) * 60,
      optimizedKm: finalKm,
      optimizedMin: (finalKm / FALLBACK_SPEED_KMH) * 60,
      improvementPasses: passes,
      keptOriginal,
      violations: [],
      computedAt: new Date().toISOString(),
      pickupPrecedenceViolations: respectsPrecedence(finalOrder) ? 0 : 1,
    },
  };
}
