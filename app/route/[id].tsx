import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getRoute, saveRoute } from '../../lib/repo';
import { useAppStore } from '../../store/useAppStore';
import { useTokens } from '../../lib/theme';
import { optimizeStops } from '../../lib/optimize';
import type { RoutePlan } from '../../lib/types';
import { Button, IconButton } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { Card } from '../../components/ui/Card';
import { StopColorDot } from '../../components/ui/StopColorDot';
import { RouteMap } from '../../components/map/RouteMap';

export default function RoutePlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const refreshRoutes = useAppStore((s) => s.refreshRoutes);

  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [optimizing, setOptimizing] = useState(false);

  useEffect(() => {
    if (id) getRoute(id).then(setRoute);
  }, [id]);

  const km = route?.optimization?.optimizedKm ?? 0;
  const minutes = route?.optimization?.optimizedMin ?? 0;
  const savedKm =
    route?.optimization?.originalKm != null ? Math.max(0, route.optimization.originalKm - route.optimization.optimizedKm) : 0;

  async function reoptimize() {
    if (!route) return;
    setOptimizing(true);
    const { order, diagnostics } = optimizeStops(route.start.coord, route.end.coord, route.stops);
    const updated: RoutePlan = { ...route, stops: order, optimization: diagnostics, status: 'optimized' };
    await saveRoute(updated);
    setRoute(updated);
    await refreshRoutes();
    setOptimizing(false);
  }

  async function startRoute() {
    if (!route) return;
    const updated: RoutePlan = { ...route, status: 'in_progress' };
    await saveRoute(updated);
    await refreshRoutes();
    router.push(`/deliver/${updated.id}`);
  }

  if (!route) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12 }}>
        <View className="px-4">
          <IconButton name="back" accessibilityLabel="Back" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 24 }}
    >
      <View className="flex-row items-center justify-between mb-2.5">
        <IconButton name="back" accessibilityLabel="Back" onPress={() => router.back()} />
        <Text className="text-ink text-[15px] font-bold">{route.name}</Text>
        <IconButton
          name="more"
          accessibilityLabel="Route options"
          onPress={() =>
            Alert.alert(route.name, undefined, [
              { text: 'Re-optimize', onPress: reoptimize },
              { text: 'Delete', style: 'destructive', onPress: () => Alert.alert('Coming later', 'Delete from History for now.') },
              { text: 'Close', style: 'cancel' },
            ])
          }
        />
      </View>

      <RouteMap stops={route.stops} />

      <View className="flex-row items-baseline gap-1.5 mt-3">
        <Text className="text-ink text-[13.5px] font-bold">
          {route.stops.length} stops · {km.toFixed(1)} km · {Math.round(minutes / 60)}h {Math.round(minutes % 60)}m
        </Text>
      </View>
      <View className="flex-row gap-2 mt-1.5">
        {route.optimization && !route.optimization.keptOriginal ? (
          <Chip tone="success" label={`✓ Optimized · saved ${savedKm.toFixed(1)} km`} />
        ) : (
          <Chip tone="neutral" label="Not yet optimized" />
        )}
        {route.optimization?.matrixSource === 'unavailable' ? <Chip tone="warning" label="Estimated (no road-time matrix)" /> : null}
      </View>

      {route.health.length ? (
        <Card accent="amber" className="mt-3.5">
          <Text className="text-amber text-[13.5px] font-bold">⚠ Route Health ({route.health.length})</Text>
          <View className="mt-1.5 gap-1">
            {route.health.map((h) => (
              <Text key={h.id} className="text-ink-muted text-[12.5px]">
                • {h.message}
              </Text>
            ))}
          </View>
        </Card>
      ) : null}

      <Text className="text-ink-faint text-[10.5px] font-bold uppercase tracking-wide mt-4 mb-2">Stops</Text>
      <View className="gap-1.5">
        {route.stops.map((s) => (
          <View key={s.id} className="flex-row items-center justify-between border-b border-border py-2">
            <View className="flex-row items-center gap-2.5 flex-shrink">
              <Text className="text-ink-faint text-[12px] w-5">{s.seq}</Text>
              <StopColorDot hex={s.customColor} />
              <Text className="text-ink text-[13.5px] font-semibold flex-shrink" numberOfLines={1}>
                {s.address}
              </Text>
            </View>
            <Text className="text-ink-muted text-[12px]">{s.status === 'delivered' ? '✓' : s.status === 'failed' ? '✕' : s.status}</Text>
          </View>
        ))}
      </View>

      <View className="mt-4">
        <Button label={optimizing ? 'Optimizing…' : 'Re-optimize'} variant="secondary" fullWidth onPress={reoptimize} loading={optimizing} icon="sync" />
      </View>
    </ScrollView>

      <View
        style={{ backgroundColor: t.surface, borderTopWidth: 1, borderColor: t.border, padding: 14, paddingBottom: insets.bottom + 14, flexDirection: 'row', gap: 10 }}
      >
        <View className="flex-1">
          <Button label="Organize" variant="secondary" fullWidth onPress={() => router.push(`/organize/${route.id}`)} />
        </View>
        <View className="flex-1">
          <Button label={route.status === 'in_progress' ? 'Continue delivery' : 'Start route'} fullWidth onPress={startRoute} />
        </View>
      </View>
    </View>
  );
}
