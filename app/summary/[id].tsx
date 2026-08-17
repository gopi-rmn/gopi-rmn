import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Share, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getRoute, saveRoute } from '../../lib/repo';
import { useAppStore } from '../../store/useAppStore';
import { useTokens } from '../../lib/theme';
import { stopTally } from '../../lib/timeline';
import { STOP_COLOURS, type RoutePlan } from '../../lib/types';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export default function SummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const refreshRoutes = useAppStore((s) => s.refreshRoutes);

  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [odoStart, setOdoStart] = useState('');
  const [odoEnd, setOdoEnd] = useState('');
  const [fuelL, setFuelL] = useState('');
  const [fuelCost, setFuelCost] = useState('');
  const [pay, setPay] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (id) getRoute(id).then((r) => r && setRoute(r));
  }, [id]);

  const tally = route ? stopTally(route.stops) : null;
  const km = route?.optimization?.optimizedKm ?? 0;

  const profit = useMemo(() => {
    const p = parseFloat(pay) || 0;
    const f = parseFloat(fuelCost) || 0;
    return p - f;
  }, [pay, fuelCost]);
  const costPerStop = tally && tally.total ? (parseFloat(fuelCost) || 0) / tally.total : 0;

  const colourBreakdown = useMemo(() => {
    if (!route) return [];
    const counts = new Map<string, number>();
    for (const s of route.stops) {
      if (!s.customColor) continue;
      counts.set(s.customColor, (counts.get(s.customColor) ?? 0) + 1);
    }
    return STOP_COLOURS.filter((c) => counts.has(c.hex)).map((c) => ({ ...c, count: counts.get(c.hex)! }));
  }, [route]);

  const problemStops = route ? route.stops.filter((s) => s.status === 'failed' || (s.addressVerification && s.addressVerification !== 'verified')) : [];

  async function finishDay() {
    if (!route) return;
    const updated: RoutePlan = {
      ...route,
      status: 'complete',
      summary: {
        odometerStart: parseFloat(odoStart) || undefined,
        odometerEnd: parseFloat(odoEnd) || undefined,
        fuelLitres: parseFloat(fuelL) || undefined,
        fuelCost: parseFloat(fuelCost) || undefined,
        pay: parseFloat(pay) || undefined,
        notes: notes || undefined,
        finalizedAt: new Date().toISOString(),
      },
    };
    await saveRoute(updated);
    await refreshRoutes();
    router.replace('/(tabs)');
  }

  function shareSummary() {
    if (!route || !tally) return;
    Share.share({
      message: `${route.name}: ${tally.total} stops, ${tally.delivered} delivered, ${km.toFixed(1)} km. Profit $${profit.toFixed(2)}.`,
    });
  }

  if (!route || !tally) {
    return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 24 }}>
        <IconButton name="back" accessibilityLabel="Back" onPress={() => router.back()} />

        <View style={{ alignItems: 'center', marginTop: 14, marginBottom: 18 }}>
          <View style={{ width: 46, height: 46, borderRadius: 999, backgroundColor: t.successTint, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
            <Text style={{ color: t.success, fontSize: 20, fontWeight: '800' }}>✓</Text>
          </View>
          <Text style={{ color: t.ink, fontSize: 17, fontWeight: '800' }}>Route complete</Text>
          <Text style={{ color: t.inkMuted, fontSize: 12, marginTop: 2 }}>
            {tally.total} stops · {tally.delivered} ✓ · {tally.failed} ✕ · {tally.skipped} ↷ · {km.toFixed(1)} km
          </Text>
        </View>

        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 4 }}>Odometer start</Text>
              <TextInput value={odoStart} onChangeText={setOdoStart} keyboardType="numeric" placeholder="0" placeholderTextColor={t.inkFaint} className="h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 4 }}>Odometer end</Text>
              <TextInput value={odoEnd} onChangeText={setOdoEnd} keyboardType="numeric" placeholder="0" placeholderTextColor={t.inkFaint} className="h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 4 }}>Fuel litres</Text>
              <TextInput value={fuelL} onChangeText={setFuelL} keyboardType="numeric" placeholder="0" placeholderTextColor={t.inkFaint} className="h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 4 }}>Fuel cost</Text>
              <TextInput value={fuelCost} onChangeText={setFuelCost} keyboardType="numeric" placeholder="0.00" placeholderTextColor={t.inkFaint} className="h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
            </View>
          </View>
          <View>
            <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 4 }}>Pay</Text>
            <TextInput value={pay} onChangeText={setPay} keyboardType="numeric" placeholder="0.00" placeholderTextColor={t.inkFaint} className="h-11 rounded-xl border border-border bg-surface px-3 text-ink" />
          </View>
        </View>

        <View style={{ marginTop: 16, backgroundColor: t.tealTint, borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ color: t.teal, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>Profit</Text>
            <Text style={{ color: t.tealDeep, fontSize: 26, fontWeight: '800' }}>${profit.toFixed(2)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: t.inkMuted, fontSize: 11.5 }}>Cost per stop</Text>
            <Text style={{ color: t.ink, fontSize: 13.5, fontWeight: '700' }}>${costPerStop.toFixed(2)}</Text>
          </View>
        </View>

        {colourBreakdown.length ? (
          <>
            <Text className="text-ink-faint text-[10.5px] font-bold uppercase tracking-wide mt-4 mb-2">Stop colours</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {colourBreakdown.map((c) => (
                <View key={c.hex} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 11, height: 11, borderRadius: 999, backgroundColor: c.hex }} />
                  <Text style={{ color: t.ink, fontSize: 12.5 }}>
                    {c.name} <Text style={{ fontWeight: '700' }}>{c.count}</Text>
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {problemStops.length ? (
          <Card accent="danger" className="mt-4">
            <Text style={{ color: t.danger, fontSize: 13.5, fontWeight: '700' }}>⚠ {problemStops.length} stop{problemStops.length > 1 ? 's need' : ' needs'} attention</Text>
            {problemStops.map((s) => (
              <Text key={s.id} style={{ color: t.inkMuted, fontSize: 12, marginTop: 3 }}>
                {s.address} · {s.failureReason ?? 'address needs review'}
              </Text>
            ))}
          </Card>
        ) : null}

        <View style={{ marginTop: 16 }}>
          <Text style={{ color: t.inkMuted, fontSize: 12, marginBottom: 4 }}>Notes</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Anything worth remembering about today"
            placeholderTextColor={t.inkFaint}
            multiline
            className="min-h-[70px] rounded-xl border border-border bg-surface px-3 py-2.5 text-ink"
          />
        </View>
      </ScrollView>

      <View style={{ backgroundColor: t.surface, borderTopWidth: 1, borderColor: t.border, padding: 14, paddingBottom: insets.bottom + 14, flexDirection: 'row', gap: 10 }}>
        <IconButton name="share" accessibilityLabel="Share summary" onPress={shareSummary} size={48} />
        <View style={{ flex: 1 }}>
          <Button label="Finish day" fullWidth onPress={finishDay} />
        </View>
      </View>
    </View>
  );
}
