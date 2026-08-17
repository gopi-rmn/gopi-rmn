// Resolves a Places `placeId` to a canonical address + coordinates
// (Build Bible Chapter 04 §6). Deploy with:
//   supabase functions deploy place-details
//
// Request body: { placeId: string }
// Response: { label, town, postal, province, coord: { lat, lng }, formattedAddress }

import { corsHeaders, jsonResponse } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const apiKey = Deno.env.get('GOOGLE_MAPS_SERVER_KEY');
  if (!apiKey) return jsonResponse({ error: 'GOOGLE_MAPS_SERVER_KEY is not configured' }, 500);

  const { placeId } = await req.json().catch(() => ({}));
  if (!placeId || typeof placeId !== 'string') return jsonResponse({ error: 'placeId is required' }, 400);

  const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'formattedAddress,location,addressComponents',
    },
  });

  if (!res.ok) return jsonResponse({ error: `Places API error (${res.status})` }, 502);

  const data = await res.json();
  const component = (type: string) => data.addressComponents?.find((c: any) => c.types?.includes(type))?.longText ?? '';

  return jsonResponse({
    label: data.formattedAddress ?? '',
    formattedAddress: data.formattedAddress ?? '',
    town: component('locality') || component('postal_town'),
    province: component('administrative_area_level_1'),
    postal: component('postal_code'),
    coord: { lat: data.location?.latitude, lng: data.location?.longitude },
  });
});
