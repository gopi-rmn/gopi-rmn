// Proxies Google Places Autocomplete so the Places key never ships in the
// app (Build Bible Chapter 04 §6). Deploy with:
//   supabase functions deploy places-search
//   supabase secrets set GOOGLE_MAPS_SERVER_KEY=...
//
// Request body: { query: string, near?: { lat: number, lng: number } }
// Response: { results: { placeId, label, secondary, distanceKm? }[] }

import { corsHeaders, jsonResponse } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const apiKey = Deno.env.get('GOOGLE_MAPS_SERVER_KEY');
  if (!apiKey) return jsonResponse({ error: 'GOOGLE_MAPS_SERVER_KEY is not configured' }, 500);

  const { query, near } = await req.json().catch(() => ({}));
  if (!query || typeof query !== 'string') return jsonResponse({ error: 'query is required' }, 400);

  const body: Record<string, unknown> = {
    input: query,
    includedRegionCodes: ['ca'],
  };
  if (near?.lat && near?.lng) {
    body.locationBias = { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 50000 } };
  }

  const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return jsonResponse({ error: `Places API error (${res.status})` }, 502);
  }

  const data = await res.json();
  const results = (data.suggestions ?? [])
    .map((s: any) => s.placePrediction)
    .filter(Boolean)
    .map((p: any) => ({
      placeId: p.placeId,
      label: p.structuredFormat?.mainText?.text ?? p.text?.text ?? '',
      secondary: p.structuredFormat?.secondaryText?.text ?? '',
    }));

  return jsonResponse({ results });
});
