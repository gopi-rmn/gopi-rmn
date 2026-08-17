import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAppStore } from '../../store/useAppStore';
import { useTokens } from '../../lib/theme';
import { saveRoute } from '../../lib/repo';
import { optimizeStops } from '../../lib/optimize';
import { OTTAWA_HOME_BASE, buildDemoDeliveries } from '../../lib/seed';
import { isSupabaseConfigured } from '../../lib/supabase';
import { getPlaceDetails, searchAddress, type PlaceSuggestion } from '../../lib/places';
import type { DraftDelivery, EndMode, Package, RoutePlan, Stop } from '../../lib/types';
import { DEFAULT_PREFERENCES } from '../../lib/types';
import { Button, IconButton } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { ComingLater } from '../../components/ui/EmptyState';
import { Chip } from '../../components/ui/Chip';

const DRAFT_KEY = 'routepilot-draft-v1';

interface Draft {
  name: string;
  start: { label: string; lat: number; lng: number } | null;
  endMode: EndMode;
  deliveries: (DraftDelivery & { packages: Package[] })[];
  firstRoleResolved: boolean;
}

function emptyDraft(): Draft {
  return { name: 'New route', start: null, endMode: 'same', deliveries: [], firstRoleResolved: false };
}

function normalizedKey(address: string, postal: string) {
  return `${address.trim().toLowerCase()}|${postal.trim().toLowerCase()}`;
}

export default function NewRouteWizard() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const refreshRoutes = useAppStore((s) => s.refreshRoutes);

  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [loaded, setLoaded] = useState(false);
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [pasteSheetOpen, setPasteSheetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [optimizing, setOptimizing] = useState(false);

  const [addrText, setAddrText] = useState('');
  const [townText, setTownText] = useState('Ottawa');
  const [postalText, setPostalText] = useState('');
  const [pasteText, setPasteText] = useState('');

  const liveSearch = isSupabaseConfigured();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!liveSearch || searchQuery.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const handle = setTimeout(() => {
      searchAddress(searchQuery, draft.start ? { lat: draft.start.lat, lng: draft.start.lng } : undefined)
        .then(setSearchResults)
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, liveSearch]);

  async function selectSuggestion(s: PlaceSuggestion) {
    const details = await getPlaceDetails(s.placeId);
    if (!details) {
      Alert.alert("Couldn't load that address", 'Try again or add it manually below.');
      return;
    }
    addDelivery(details.formattedAddress || s.label, details.town || townText, details.postal, details.coord, 'verified');
    setSearchQuery('');
    setSearchResults([]);
    setAddSheetOpen(false);
  }

  useEffect(() => {
    AsyncStorage.getItem(DRAFT_KEY).then((raw) => {
      if (raw) {
        try {
          setDraft(JSON.parse(raw));
        } catch {
          // ignore corrupt draft
        }
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft, loaded]);

  function addDelivery(
    address: string,
    town: string,
    postal: string,
    coord: { lat: number; lng: number },
    verification: 'verified' | 'manual' = 'manual'
  ) {
    setDraft((d) => {
      const key = normalizedKey(address, postal);
      const existingIdx = d.deliveries.findIndex((del) => normalizedKey(del.address, del.postal) === key);
      let deliveries: (DraftDelivery & { packages: Package[] })[];
      if (existingIdx >= 0) {
        deliveries = d.deliveries.map((del, i) =>
          i === existingIdx
            ? { ...del, packageCount: del.packageCount + 1, packages: [...del.packages, { id: `pkg_${Date.now()}`, trackingId: '', size: 'M', weightKg: 1, priority: false, colour: 'slate', colourLabel: 'Unassigned' }] }
            : del
        );
      } else {
        const id = `d_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        deliveries = [
          ...d.deliveries,
          {
            id,
            address,
            town,
            postal,
            coord,
            packageCount: 1,
            addressVerification: verification,
            kind: 'delivery',
            packages: [{ id: `pkg_${id}`, trackingId: '', size: 'M', weightKg: 1, priority: false, colour: 'slate', colourLabel: 'Unassigned' }],
          },
        ];
      }
      const needsRole = !d.start && !d.firstRoleResolved && deliveries.length === 1;
      if (needsRole) setTimeout(() => setRoleSheetOpen(true), 0);
      return { ...d, deliveries };
    });
  }

  function resolveFirstRole(role: 'start_finish' | 'start_only' | 'delivery') {
    setDraft((d) => {
      const first = d.deliveries[0];
      if (!first) return d;
      if (role === 'delivery') return { ...d, firstRoleResolved: true };
      const start = { label: first.address, lat: first.coord.lat, lng: first.coord.lng };
      return {
        ...d,
        start,
        endMode: role === 'start_finish' ? 'same' : 'open',
        firstRoleResolved: true,
        deliveries: d.deliveries.slice(1),
      };
    });
    setRoleSheetOpen(false);
  }

  function removeDelivery(id: string) {
    setDraft((d) => ({ ...d, deliveries: d.deliveries.filter((x) => x.id !== id) }));
  }

  function move(id: string, dir: -1 | 1) {
    setDraft((d) => {
      const idx = d.deliveries.findIndex((x) => x.id === id);
      const swapWith = idx + dir;
      if (idx < 0 || swapWith < 0 || swapWith >= d.deliveries.length) return d;
      const next = [...d.deliveries];
      [next[idx], next[swapWith]] = [next[swapWith]!, next[idx]!];
      return { ...d, deliveries: next };
    });
  }

  function loadDemoIntoDraft() {
    const demo = buildDemoDeliveries() as (DraftDelivery & { __packages: Package[] })[];
    setDraft({
      name: 'Ottawa run',
      start: { label: OTTAWA_HOME_BASE.label, lat: OTTAWA_HOME_BASE.coord.lat, lng: OTTAWA_HOME_BASE.coord.lng },
      endMode: 'same',
      firstRoleResolved: true,
      deliveries: demo.map((d) => ({ ...d, packages: d.__packages })),
    });
  }

  function submitPaste() {
    const lines = pasteText.split('\n').map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      // No live geocoder wired up yet — plot pasted rows near the home base
      // in a small offset ring so they're visibly distinct on the map,
      // and mark them for manual review rather than pretending we resolved them.
      const jitter = (Math.random() - 0.5) * 0.06;
      addDelivery(line, townText, '', { lat: OTTAWA_HOME_BASE.coord.lat + jitter, lng: OTTAWA_HOME_BASE.coord.lng + jitter });
    }
    setPasteText('');
    setPasteSheetOpen(false);
  }

  function submitAddSheet() {
    if (!addrText.trim()) return;
    const jitter = (Math.random() - 0.5) * 0.05;
    addDelivery(addrText.trim(), townText.trim() || 'Ottawa', postalText.trim(), {
      lat: OTTAWA_HOME_BASE.coord.lat + jitter,
      lng: OTTAWA_HOME_BASE.coord.lng + jitter,
    });
    setAddrText('');
    setPostalText('');
    setAddSheetOpen(false);
  }

  const canOptimize = !!draft.start && draft.deliveries.length >= 2;

  async function optimize() {
    if (!draft.start) return;
    setOptimizing(true);
    const stops: Stop[] = draft.deliveries.map((d, i) => ({
      id: d.id,
      seq: i + 1,
      address: d.address,
      town: d.town,
      postal: d.postal,
      coord: d.coord,
      packages: d.packages,
      status: 'pending',
      addressVerification: d.addressVerification ?? 'manual',
      kind: d.kind ?? 'delivery',
      priority: 'normal',
    }));
    const startCoord = { lat: draft.start.lat, lng: draft.start.lng };
    const endCoord = draft.endMode === 'same' ? startCoord : stops[stops.length - 1]?.coord ?? startCoord;
    const { order, diagnostics } = optimizeStops(startCoord, endCoord, stops);

    const route: RoutePlan = {
      id: `route_${Date.now()}`,
      name: draft.name || 'New route',
      createdAt: new Date().toISOString(),
      status: 'optimized',
      start: { label: draft.start.label, coord: startCoord },
      end: { label: draft.endMode === 'same' ? draft.start.label : 'Last stop', coord: endCoord },
      stops: order,
      preferences: { ...DEFAULT_PREFERENCES, endMode: draft.endMode },
      health: draft.deliveries.some((d) => d.addressVerification !== 'verified')
        ? [{ id: 'h1', severity: 'warning', message: 'Some addresses need review' }]
        : [],
      optimization: diagnostics,
    };
    await saveRoute(route);
    await refreshRoutes();
    await AsyncStorage.removeItem(DRAFT_KEY);
    setDraft(emptyDraft());
    setOptimizing(false);
    router.push(`/route/${route.id}`);
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}>
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-ink text-[19px] font-bold">New route</Text>
          <Pressable onPress={() => setSettingsOpen(true)}>
            <Text className="text-teal text-[13px] font-bold">Route settings</Text>
          </Pressable>
        </View>

        <View className="flex-row flex-wrap gap-2.5 mb-5">
          <Pressable onPress={() => setAddSheetOpen(true)} className="flex-1 min-w-[46%] bg-surface border border-border rounded-2xl p-3.5 items-start">
            <Text className="text-ink text-[13.5px] font-bold">Search address</Text>
            <Text className="text-ink-faint text-[11px] mt-1">Type an address to add</Text>
          </Pressable>
          <Pressable onPress={() => setPasteSheetOpen(true)} className="flex-1 min-w-[46%] bg-surface border border-border rounded-2xl p-3.5 items-start">
            <Text className="text-ink text-[13.5px] font-bold">Paste list</Text>
            <Text className="text-ink-faint text-[11px] mt-1">One address per line</Text>
          </Pressable>
          <View className="flex-1 min-w-[46%] bg-surface-2 rounded-2xl p-3.5 items-start opacity-70">
            <Text className="text-ink-muted text-[13.5px] font-bold">Scan / import</Text>
            <Text className="text-ink-faint text-[10.5px] mt-1 font-bold uppercase">Coming later</Text>
          </View>
          <Pressable onPress={loadDemoIntoDraft} className="flex-1 min-w-[46%] bg-surface border border-border rounded-2xl p-3.5 items-start">
            <Text className="text-ink text-[13.5px] font-bold">Load demo</Text>
            <Text className="text-ink-faint text-[11px] mt-1">24 Ottawa stops</Text>
          </Pressable>
        </View>

        {draft.start ? (
          <View className="bg-surface border border-border rounded-2xl p-3.5 mb-1" style={{ borderLeftWidth: 3, borderLeftColor: t.teal }}>
            <Text style={{ color: t.teal, fontSize: 10.5, fontWeight: '700', textTransform: 'uppercase' }}>Start</Text>
            <Text className="text-ink text-[13.5px] font-bold mt-0.5">
              {draft.start.label} <Text className="text-ink-muted font-normal">· {draft.endMode === 'same' ? 'round trip' : draft.endMode}</Text>
            </Text>
          </View>
        ) : null}

        <Text className="text-ink-faint text-[10.5px] font-bold uppercase tracking-wide mt-4 mb-2">
          Deliveries ({draft.deliveries.length})
        </Text>

        <View className="gap-2">
          {draft.deliveries.map((d, i) => (
            <View key={d.id} className="bg-surface border border-border rounded-xl px-3 py-2.5 flex-row items-center gap-2.5">
              <View className="w-6 h-6 rounded-full bg-surface-2 items-center justify-center">
                <Text className="text-ink text-[11px] font-bold">{i + 1}</Text>
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-ink text-[13.5px] font-semibold" numberOfLines={1}>
                  {d.address}
                </Text>
                <View className="flex-row items-center gap-1.5 mt-0.5">
                  <Text className="text-ink-muted text-[11.5px]">{d.packageCount} package{d.packageCount > 1 ? 's' : ''}</Text>
                  {d.addressVerification !== 'verified' ? <Chip tone="warning" label="Check" /> : null}
                </View>
              </View>
              <Pressable onPress={() => move(d.id, -1)} disabled={i === 0} accessibilityLabel="Move up" style={{ opacity: i === 0 ? 0.3 : 1 }}>
                <Text style={{ color: t.ink, fontSize: 16 }}>↑</Text>
              </Pressable>
              <Pressable onPress={() => move(d.id, 1)} disabled={i === draft.deliveries.length - 1} accessibilityLabel="Move down" style={{ opacity: i === draft.deliveries.length - 1 ? 0.3 : 1 }}>
                <Text style={{ color: t.ink, fontSize: 16 }}>↓</Text>
              </Pressable>
              <IconButton name="x" accessibilityLabel={`Remove ${d.address}`} size={30} onPress={() => Alert.alert('Remove stop', d.address, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => removeDelivery(d.id) }])} />
            </View>
          ))}
          {draft.deliveries.length === 0 ? (
            <Text className="text-ink-faint text-[13px] text-center py-6">Add stops using search, paste, or the demo data above.</Text>
          ) : null}
        </View>
      </ScrollView>

      <View style={{ backgroundColor: t.surface, borderTopWidth: 1, borderColor: t.border, padding: 14, paddingBottom: insets.bottom + 14, flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Button label="Route settings" variant="secondary" fullWidth onPress={() => setSettingsOpen(true)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label={optimizing ? 'Optimizing…' : 'Optimize'}
            fullWidth
            disabled={!canOptimize}
            disabledReason={!draft.start ? 'Add a start point' : 'Add at least 2 stops'}
            loading={optimizing}
            onPress={optimize}
          />
        </View>
      </View>

      <Sheet visible={roleSheetOpen} onClose={() => setRoleSheetOpen(false)} title="How should we use this address?">
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Start & finish (round trip)" fullWidth onPress={() => resolveFirstRole('start_finish')} />
          <Button label="Start only" variant="secondary" fullWidth onPress={() => resolveFirstRole('start_only')} />
          <Button label="It's a delivery" variant="secondary" fullWidth onPress={() => resolveFirstRole('delivery')} />
        </View>
      </Sheet>

      <Sheet visible={addSheetOpen} onClose={() => setAddSheetOpen(false)} title="Add an address">
        <View style={{ gap: 10, paddingBottom: 8 }}>
          {liveSearch ? (
            <>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search a Canadian address"
                placeholderTextColor={t.inkFaint}
                className="h-11 rounded-xl border border-border bg-surface px-3 text-ink"
                autoFocus
              />
              {searching ? <Text style={{ color: t.inkFaint, fontSize: 12 }}>Searching…</Text> : null}
              {searchResults.map((r) => (
                <Pressable key={r.placeId} onPress={() => selectSuggestion(r)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: t.border }}>
                  <Text style={{ color: t.ink, fontSize: 14, fontWeight: '600' }}>{r.label}</Text>
                  <Text style={{ color: t.inkMuted, fontSize: 12 }}>{r.secondary}</Text>
                </Pressable>
              ))}
              <Text style={{ color: t.inkFaint, fontSize: 11.5, marginTop: 4 }}>No match? Add it manually:</Text>
            </>
          ) : (
            <ComingLater label="Live address autocomplete — add a Supabase project to enable" />
          )}
          <TextInput value={addrText} onChangeText={setAddrText} placeholder="Street address" placeholderTextColor={t.inkFaint} className="h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput value={townText} onChangeText={setTownText} placeholder="Town" placeholderTextColor={t.inkFaint} className="flex-1 h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
            <TextInput value={postalText} onChangeText={setPostalText} placeholder="Postal code" placeholderTextColor={t.inkFaint} className="flex-1 h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
          </View>
          <Button label="Add stop" fullWidth onPress={submitAddSheet} disabled={!addrText.trim()} />
        </View>
      </Sheet>

      <Sheet visible={pasteSheetOpen} onClose={() => setPasteSheetOpen(false)} title="Paste a list of addresses">
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <TextInput
            value={pasteText}
            onChangeText={setPasteText}
            placeholder={'118 Somerset St W\n55 Bank St\n2714 Baseline Rd'}
            placeholderTextColor={t.inkFaint}
            multiline
            className="min-h-[120px] rounded-xl border border-border bg-surface px-3 py-2.5 text-ink"
          />
          <Button label={`Add ${pasteText.split('\n').filter((l) => l.trim()).length} stops`} fullWidth disabled={!pasteText.trim()} onPress={submitPaste} />
        </View>
      </Sheet>

      <Sheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} title="Route settings">
        <View style={{ gap: 12, paddingBottom: 8 }}>
          <View>
            <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 4 }}>Route name</Text>
            <TextInput value={draft.name} onChangeText={(v) => setDraft((d) => ({ ...d, name: v }))} className="h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
          </View>
          <View>
            <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 6 }}>Finish mode</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(['same', 'open', 'different'] as EndMode[]).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setDraft((d) => ({ ...d, endMode: m }))}
                  style={{ paddingHorizontal: 12, height: 32, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: draft.endMode === m ? t.teal : t.surface2 }}
                >
                  <Text style={{ color: draft.endMode === m ? '#fff' : t.inkMuted, fontSize: 12, fontWeight: '700' }}>
                    {m === 'same' ? 'Round trip' : m === 'open' ? 'End at last stop' : 'Custom address'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <ComingLater label="Strategy, time windows, avoid highways / tolls" />
        </View>
      </Sheet>
    </View>
  );
}
