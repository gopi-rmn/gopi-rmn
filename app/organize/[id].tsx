import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { bulkAssignStops, getRoute, listPositions, listZones } from '../../lib/repo';
import { useTokens } from '../../lib/theme';
import { DEFAULT_ZONE, STOP_COLOURS, type RoutePlan, type Stop } from '../../lib/types';
import { Button, IconButton } from '../../components/ui/Button';
import { ComingLater } from '../../components/ui/EmptyState';
import { Sheet } from '../../components/ui/Sheet';
import { StopColorDot } from '../../components/ui/StopColorDot';

type GroupBy = 'sequence' | 'town' | 'zone';
type OrgRecord = { id: string; name: string; colour: string; label: string };

export default function OrganizeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [zones, setZones] = useState<OrgRecord[]>([]);
  const [positions, setPositions] = useState<OrgRecord[]>([]);
  const [groupBy, setGroupBy] = useState<GroupBy>('zone');

  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [zoneSheetOpen, setZoneSheetOpen] = useState(false);
  const [positionSheetOpen, setPositionSheetOpen] = useState(false);
  const [colourSheetOpen, setColourSheetOpen] = useState(false);

  function load() {
    if (id) getRoute(id).then(setRoute);
    listZones().then(setZones);
    listPositions().then(setPositions);
  }
  useEffect(load, [id]);

  const zoneNames = useMemo(() => new Map(zones.map((z) => [z.id, z.name])), [zones]);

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
    const byZone = new Map<string, Stop[]>();
    for (const s of route.stops) {
      const key = s.zoneId ?? DEFAULT_ZONE.id;
      byZone.set(key, [...(byZone.get(key) ?? []), s]);
    }
    return [...byZone.entries()].map(([key, stops]) => ({ key, label: zoneNames.get(key) ?? 'Unassigned', stops }));
  }, [route, groupBy, zoneNames]);

  function toggle(stopId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(stopId)) next.delete(stopId);
      else next.add(stopId);
      return next;
    });
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelected(new Set());
  }

  async function applyZone(zoneId: string) {
    await bulkAssignStops([...selected], { zoneId });
    setZoneSheetOpen(false);
    exitSelectMode();
    load();
  }
  async function applyPosition(positionId: string) {
    await bulkAssignStops([...selected], { positionId });
    setPositionSheetOpen(false);
    exitSelectMode();
    load();
  }
  async function applyColour(hex: string | null) {
    await bulkAssignStops([...selected], { customColor: hex ?? undefined });
    setColourSheetOpen(false);
    exitSelectMode();
    load();
  }

  if (!route) {
    return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: selectMode && selected.size ? 110 : 24 }}>
        <View className="flex-row items-center justify-between mb-3">
          <IconButton name="back" accessibilityLabel="Back" onPress={() => router.back()} />
          <Text className="text-ink text-[15px] font-bold">Organize</Text>
          <Pressable onPress={() => (selectMode ? exitSelectMode() : setSelectMode(true))}>
            <Text style={{ color: t.teal, fontSize: 13, fontWeight: '700' }}>{selectMode ? 'Cancel' : 'Select'}</Text>
          </Pressable>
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
              {g.stops.map((s) => {
                const isSelected = selected.has(s.id);
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => (selectMode ? toggle(s.id) : undefined)}
                    className="flex-row items-center justify-between bg-surface border rounded-xl px-3 py-2.5"
                    style={{ borderColor: isSelected ? t.teal : t.border, borderWidth: isSelected ? 2 : 1, backgroundColor: isSelected ? t.tealTint : t.surface }}
                  >
                    <View className="flex-row items-center gap-2.5 flex-shrink">
                      {selectMode ? (
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 6,
                            borderWidth: 1.5,
                            borderColor: isSelected ? t.teal : t.border,
                            backgroundColor: isSelected ? t.teal : 'transparent',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {isSelected ? <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✓</Text> : null}
                        </View>
                      ) : null}
                      <Text className="text-ink text-[13px] font-semibold flex-shrink" numberOfLines={1}>
                        {s.seq}. {s.address}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <StopColorDot hex={s.customColor} size={9} />
                      <Text className="text-ink-muted text-[11.5px]">{s.packages.length} pkg</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        <View className="mt-2">
          <ComingLater label="Save grouping as template" />
        </View>
        <View className="mt-2">
          <ComingLater label="Print-friendly loading list" />
        </View>
      </ScrollView>

      {selectMode && selected.size > 0 ? (
        <View style={{ backgroundColor: t.surface, borderTopWidth: 1, borderColor: t.border, padding: 14, paddingBottom: insets.bottom + 14, gap: 8 }}>
          <Text style={{ color: t.inkMuted, fontSize: 12, fontWeight: '600' }}>{selected.size} selected</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button label="Zone" variant="secondary" fullWidth onPress={() => setZoneSheetOpen(true)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Position" variant="secondary" fullWidth onPress={() => setPositionSheetOpen(true)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Colour" fullWidth onPress={() => setColourSheetOpen(true)} />
            </View>
          </View>
        </View>
      ) : null}

      <Sheet visible={zoneSheetOpen} onClose={() => setZoneSheetOpen(false)} title={`Assign zone to ${selected.size} stops`}>
        <View style={{ gap: 4, paddingBottom: 10 }}>
          {zones.map((z) => (
            <Pressable key={z.id} onPress={() => applyZone(z.id)} style={{ paddingVertical: 13, borderBottomWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: t.inkMuted }}>{z.label}</Text>
              </View>
              <Text style={{ color: t.ink, fontSize: 15 }}>{z.name}</Text>
            </Pressable>
          ))}
        </View>
      </Sheet>

      <Sheet visible={positionSheetOpen} onClose={() => setPositionSheetOpen(false)} title={`Assign vehicle position to ${selected.size} stops`}>
        <View style={{ gap: 4, paddingBottom: 10 }}>
          {positions.map((p) => (
            <Pressable key={p.id} onPress={() => applyPosition(p.id)} style={{ paddingVertical: 13, borderBottomWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: t.inkMuted }}>{p.label}</Text>
              </View>
              <Text style={{ color: t.ink, fontSize: 15 }}>{p.name}</Text>
            </Pressable>
          ))}
        </View>
      </Sheet>

      <Sheet visible={colourSheetOpen} onClose={() => setColourSheetOpen(false)} title={`Set stop colour for ${selected.size} stops`}>
        <View style={{ gap: 4, paddingBottom: 10 }}>
          {STOP_COLOURS.map((c) => (
            <Pressable key={c.hex} onPress={() => applyColour(c.hex)} style={{ paddingVertical: 13, borderBottomWidth: 1, borderColor: t.border, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 16, height: 16, borderRadius: 999, backgroundColor: c.hex }} />
              <Text style={{ color: t.ink, fontSize: 15 }}>{c.name}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => applyColour(null)} style={{ paddingVertical: 13 }}>
            <Text style={{ color: t.inkMuted, fontSize: 15 }}>None</Text>
          </Pressable>
        </View>
      </Sheet>
    </View>
  );
}
