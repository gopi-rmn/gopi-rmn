import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

import { getRoute, setArrived, setStopStatus, undoStopStatus } from '../../lib/repo';
import { captureProofPhoto } from '../../lib/proof';
import { useAppStore } from '../../store/useAppStore';
import { useTokens } from '../../lib/theme';
import { estimateFinish, formatTime, stopTally } from '../../lib/timeline';
import { openNavigation } from '../../lib/navigate';
import type { RoutePlan, Stop } from '../../lib/types';
import { Button, IconButton } from '../../components/ui/Button';
import { StopColorDot } from '../../components/ui/StopColorDot';
import { RouteMap } from '../../components/map/RouteMap';
import { Sheet } from '../../components/ui/Sheet';
import { Toast } from '../../components/ui/Toast';

const FAILURE_REASONS = ['Not home', 'Refused', 'Access blocked', 'Wrong address', 'Damaged', 'Other'];

export default function ActiveDelivery() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const refreshApp = useAppStore((s) => s.refreshRoutes);

  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [activeStopId, setActiveStopId] = useState<string | undefined>();
  const [listHidden, setListHidden] = useState(false);
  const [failureSheetOpen, setFailureSheetOpen] = useState(false);
  const [gps, setGps] = useState<'off' | 'live' | 'stale'>('off');
  const [toast, setToast] = useState<{ message: string; stopId: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const r = await getRoute(id);
    setRoute(r);
    if (r) {
      const nextPending = [...r.stops].filter((s) => s.status === 'pending').sort((a, b) => a.seq - b.seq)[0];
      setActiveStopId((prev) => (prev && r.stops.some((s) => s.id === prev) ? prev : nextPending?.id));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;
      sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 25, timeInterval: 10000 }, () => {
        setGps('live');
      });
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  async function refreshAll() {
    await load();
    await refreshApp();
  }

  function showUndo(message: string, stopId: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, stopId });
    toastTimer.current = setTimeout(() => setToast(null), 10000);
  }

  async function handleUndo() {
    if (!toast || !route) return;
    await undoStopStatus(route.id, toast.stopId);
    setToast(null);
    await refreshAll();
  }

  async function handleArrived(stop: Stop) {
    if (!route) return;
    await setArrived(route.id, stop.id);
    await refreshAll();
  }

  async function handleDelivered(stop: Stop) {
    if (!route) return;
    await setStopStatus(route.id, stop.id, 'delivered');
    showUndo(`${stop.kind === 'pickup' ? 'Picked up' : 'Delivered'} — ${stop.address}`, stop.id);
    await refreshAll();
  }

  async function handleSkip(stop: Stop) {
    if (!route) return;
    await setStopStatus(route.id, stop.id, 'skipped');
    showUndo(`Skipped — ${stop.address}`, stop.id);
    await refreshAll();
  }

  async function handleFailed(reason: string) {
    if (!route || !activeStop) return;
    await setStopStatus(route.id, activeStop.id, 'failed', { failureReason: reason });
    setFailureSheetOpen(false);
    showUndo(`Failed — ${activeStop.address}`, activeStop.id);
    await refreshAll();
  }

  async function handlePhoto(stop: Stop) {
    if (!route) return;
    const result = await captureProofPhoto(route.id, stop.id);
    if (!result.ok && result.reason) {
      Alert.alert('Couldn’t capture photo', result.reason);
      return;
    }
    if (result.ok) await refreshAll();
  }

  if (!route) {
    return <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }} />;
  }

  const activeStop = route.stops.find((s) => s.id === activeStopId);
  const tally = stopTally(route.stops);
  const finishAt = estimateFinish(route);
  const timelineRest = [...route.stops].filter((s) => s.status === 'pending' && s.id !== activeStopId).sort((a, b) => a.seq - b.seq);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 14, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton name="back" accessibilityLabel="Back" onPress={() => router.back()} size={36} />
        <Text style={{ color: t.ink, fontWeight: '800', fontSize: 13 }}>{tally.pending} left</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => Alert.alert('Sync queue', `${route.stops.length ? '' : ''}Pending updates are stored locally and sync automatically when you're online.`)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: t.surface2, borderRadius: 999, paddingHorizontal: 9, height: 26 }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: t.inkMuted }}>
              {gps === 'live' ? '● Live' : '○ GPS off'}
            </Text>
          </Pressable>
        </View>
      </View>

      {!listHidden ? <RouteMap stops={route.stops} activeStopId={activeStopId} height={Math.round(0.34 * 700)} /> : null}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 16 }}>
        {activeStop ? (
          <View style={{ backgroundColor: t.surface, borderRadius: 16, borderWidth: 1, borderColor: t.border, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 24, height: 24, borderRadius: 999, backgroundColor: activeStop.arrivedAt ? t.amber : t.teal, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{activeStop.seq}</Text>
              </View>
              <Text style={{ color: t.ink, fontWeight: '700', fontSize: 14.5, flexShrink: 1 }} numberOfLines={1}>
                {activeStop.address}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
              <Text style={{ color: t.inkMuted, fontSize: 12 }}>
                {activeStop.kind === 'pickup' ? 'Pickup' : 'Delivery'} · {activeStop.packages.length} pkg ·
              </Text>
              <StopColorDot hex={activeStop.customColor} />
              {activeStop.proof?.photo ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Text style={{ color: t.success, fontSize: 12, fontWeight: '700' }}>✓ Photo</Text>
                </View>
              ) : null}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Button label="Navigate" variant="secondary" size="lg" fullWidth icon="navigate" onPress={() => openNavigation(activeStop.coord, route.preferences.mapsProvider)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label={activeStop.arrivedAt ? (activeStop.kind === 'pickup' ? 'Picked up' : 'Delivered') : 'Arrived'}
                  size="lg"
                  fullWidth
                  onPress={() => (activeStop.arrivedAt ? handleDelivered(activeStop) : handleArrived(activeStop))}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Button label="Failed" variant="ghost" size="sm" onPress={() => setFailureSheetOpen(true)} />
              <Button label="Skip" variant="ghost" size="sm" onPress={() => handleSkip(activeStop)} />
              <Button label="Photo" variant="ghost" size="sm" onPress={() => handlePhoto(activeStop)} />
              <Button label="More" variant="ghost" size="sm" disabled disabledReason="Coming later" />
            </View>
          </View>
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 24 }}>
            <Text style={{ color: t.ink, fontWeight: '700', fontSize: 15 }}>All stops attempted</Text>
            <View style={{ marginTop: 12 }}>
              <Button label="Finish route" onPress={() => router.replace(`/summary/${route.id}`)} />
            </View>
          </View>
        )}

        {timelineRest.length ? (
          <View style={{ marginTop: 14, paddingLeft: 18, position: 'relative' }}>
            <View style={{ position: 'absolute', left: 5, top: 4, bottom: 4, width: 2, backgroundColor: t.border }} />
            {timelineRest.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setActiveStopId(s.id)}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ position: 'absolute', left: -18, width: 9, height: 9, borderRadius: 999, backgroundColor: t.inkFaint }} />
                  <Text style={{ color: t.ink, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>
                    {s.seq}. {s.address}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <Pressable
        onPress={() => setListHidden((v) => !v)}
        style={{ position: 'absolute', right: 16, bottom: 78 + insets.bottom, backgroundColor: t.ink, borderRadius: 999, paddingHorizontal: 14, height: 34, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ color: t.bg, fontSize: 12, fontWeight: '700' }}>{listHidden ? 'Show list' : 'Hide list'}</Text>
      </Pressable>

      {toast ? (
        <View style={{ position: 'absolute', left: 14, right: 14, bottom: 78 + insets.bottom }}>
          <Toast message={toast.message} actionLabel="Undo" onAction={handleUndo} />
        </View>
      ) : null}

      <View style={{ backgroundColor: t.surface, borderTopWidth: 1, borderColor: t.border, paddingHorizontal: 14, paddingTop: 10, paddingBottom: insets.bottom + 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: t.ink, fontSize: 12.5, fontWeight: '700' }}>{tally.done}/{tally.total} done</Text>
          <Text style={{ color: t.inkMuted, fontSize: 12.5 }}>finish {formatTime(finishAt)}</Text>
        </View>
        <View style={{ height: 5, borderRadius: 99, backgroundColor: t.surface2, marginTop: 6, overflow: 'hidden' }}>
          <View style={{ width: `${tally.total ? (tally.done / tally.total) * 100 : 0}%`, height: '100%', backgroundColor: t.teal }} />
        </View>
      </View>

      <Sheet visible={failureSheetOpen} onClose={() => setFailureSheetOpen(false)} title="Why did this stop fail?">
        <View style={{ gap: 8, paddingBottom: 8 }}>
          {FAILURE_REASONS.map((reason) => (
            <Pressable
              key={reason}
              onPress={() => handleFailed(reason)}
              style={{ paddingVertical: 13, borderBottomWidth: 1, borderColor: t.border }}
            >
              <Text style={{ color: t.ink, fontSize: 15 }}>{reason}</Text>
            </Pressable>
          ))}
        </View>
      </Sheet>
    </View>
  );
}
