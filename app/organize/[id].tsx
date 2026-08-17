import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getRoute, listZones } from '../../lib/repo';
import { useTokens } from '../../lib/theme';
import type { RoutePlan, Stop } from '../../lib/types';
import { DEFAULT_ZONE } from '../../lib/types';
import { IconButton } from '../../components/ui/Button';
import { ComingLater } from '../../components/ui/EmptyState';

type GroupBy = 'sequence' | 'town' | 'zone';

export default function OrganizeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [zoneNames, setZoneNames] = useState<Map<string, string>>(new Map());
  const [groupBy, setGroupBy] = useState<GroupBy>('zone');

  useEffect(() => {
    if (id) getRoute(id).then(setRoute);
    listZones().then((zones) => setZoneNames(new Map(zones.map((z) => [z.id, z.name]))));
  }, [id]);

  const groups = useMemo(() => {
    if (!route) return [] as { key: string; label: string; stops: Stop[] }[];
    if (groupBy === 'sequence') {
      return [{ key: 'all', label: 'In route order', stops: [...route.stops].sort((a, b) => a.seq - b.seq) }];
    }
    if (groupBy === 'town') {
      const byTown = new Map<string, Stop[]>();
      for (const s of route.stops) {
        const key = s.town || 'Unknown';
        byTown.set(key, [...(byTown.get(key) ?? []), s]);
      }
      return [...byTown.entries()].map(([key, stops]) => ({ key, label: key, stops }));
    }
    // zone
    const byZone = new Map<string, Stop[]>();
    for (const s of route.stops) {
      const key = s.zoneId ?? DEFAULT_ZONE.id;
      byZone.set(key, [...(byZone.get(key) ?? []), s]);
    }
    return [...byZone.entries()].map(([key, stops]) => ({ key, label: zoneNames.get(key) ?? 'Unassigned', stops }));
  }, [route, groupBy, zoneNames]);

  if (!route) {
    return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 24 }}>
        <View className="flex-row items-center justify-between mb-3">
          <IconButton name="back" accessibilityLabel="Back" onPress={() => router.back()} />
          <Text className="text-ink text-[15px] font-bold">Organize</Text>
          <View style={{ width: 44 }} />
        </View>

        <View className="flex-row gap-2 mb-4">
          {(['zone', 'town', 'sequence'] as GroupBy[]).map((g) => (
            <Pressable
              key={g}
              onPress={() => setGroupBy(g)}
              className="px-3.5 h-9 rounded-full items-center justify-center"
              style={{ backgroundColor: groupBy === g ? t.teal : t.surface2 }}
            >
              <Text style={{ color: groupBy === g ? '#fff' : t.inkMuted, fontWeight: '700', fontSize: 12.5 }}>
                {g === 'zone' ? 'Zone colour' : g === 'town' ? 'Town' : 'Sequence'}
              </Text>
            </Pressable>
          ))}
        </View>

        {groups.map((g) => (
          <View key={g.key} className="mb-5">
            <Text className="text-ink-faint text-[10.5px] font-bold uppercase tracking-wide mb-2">
              {g.label} · {g.stops.length}
            </Text>
            <View className="gap-1.5">
              {g.stops.map((s) => (
                <View key={s.id} className="flex-row items-center justify-between bg-surface border border-border rounded-xl px-3 py-2.5">
                  <Text className="text-ink text-[13px] font-semibold flex-shrink" numberOfLines={1}>
                    {s.seq}. {s.address}
                  </Text>
                  <Text className="text-ink-muted text-[11.5px]">{s.packages.length} pkg</Text>
                </View>
              ))}
            </View>
          </View>
        ))}

        <View className="mt-2">
          <ComingLater label="Bulk assign zone / position / colour" />
        </View>
        <View className="mt-2">
          <ComingLater label="Save grouping as template" />
        </View>
        <View className="mt-2">
          <ComingLater label="Print-friendly loading list" />
        </View>
      </ScrollView>
    </View>
  );
}
