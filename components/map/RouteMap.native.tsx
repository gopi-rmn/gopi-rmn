import { useMemo, useRef } from 'react';
import { View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';

import { useTokens } from '../../lib/theme';
import type { Stop } from '../../lib/types';

export function RouteMap({ stops, activeStopId, height = 220 }: { stops: Stop[]; activeStopId?: string; height?: number }) {
  const t = useTokens();
  const mapRef = useRef<MapView>(null);
  const coords = useMemo(() => stops.map((s) => ({ latitude: s.coord.lat, longitude: s.coord.lng })), [stops]);

  const initialRegion = coords.length
    ? {
        latitude: coords[0]!.latitude,
        longitude: coords[0]!.longitude,
        latitudeDelta: 0.12,
        longitudeDelta: 0.12,
      }
    : undefined;

  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: t.border }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        provider={PROVIDER_GOOGLE}
        initialRegion={initialRegion}
        onLayout={() => {
          if (coords.length > 1) mapRef.current?.fitToCoordinates(coords, { edgePadding: { top: 40, left: 40, right: 40, bottom: 40 }, animated: false });
        }}
      >
        <Polyline coordinates={coords} strokeColor={t.navy} strokeWidth={4} />
        {stops.map((s, i) => (
          <Marker
            key={s.id}
            coordinate={{ latitude: s.coord.lat, longitude: s.coord.lng }}
            title={`${s.seq}. ${s.address}`}
            pinColor={s.id === activeStopId ? t.amber : s.customColor || t.teal}
          />
        ))}
      </MapView>
    </View>
  );
}
