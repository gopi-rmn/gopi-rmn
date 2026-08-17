import { useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { useAppStore, activeRoute, mostRecentPastRoute } from '../../store/useAppStore';
import { useTokens } from '../../lib/theme';
import { estimateFinish, formatTime, stopTally } from '../../lib/timeline';
import { isSupabaseConfigured } from '../../lib/supabase';
import { syncNow } from '../../lib/sync';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';

function ProgressRing({ percent, color, track }: { percent: number; color: string; track: string }) {
  const r = 23;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={54} height={54} viewBox="0 0 54 54">
      <Circle cx={27} cy={27} r={r} stroke={track} strokeWidth={5} fill="none" />
      <Circle
        cx={27}
        cy={27}
        r={r}
        stroke={color}
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c} ${c}`}
        strokeDashoffset={c * (1 - percent)}
        transform="rotate(-90 27 27)"
      />
      <SvgText x={27} y={31} fontSize={13} fontWeight="700" fill="#fff" textAnchor="middle">
        {Math.round(percent * 100)}%
      </SvgText>
    </Svg>
  );
}

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTokens();
  const routes = useAppStore((s) => s.routes);
  const pendingCount = useAppStore((s) => s.pendingCount);
  const profile = useAppStore((s) => s.profile);
  const refreshRoutes = useAppStore((s) => s.refreshRoutes);
  const loadDemoData = useAppStore((s) => s.loadDemoData);
  const hydrated = useAppStore((s) => s.hydrated);
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    if (!isSupabaseConfigured()) {
      await refreshRoutes();
      return;
    }
    setSyncing(true);
    const result = await syncNow();
    setSyncing(false);
    if (!result.ok) Alert.alert("Couldn't sync", result.reason ?? 'Try again later.');
    await refreshRoutes();
  }

  const active = useMemo(() => activeRoute(routes), [routes]);
  const reuseCandidate = useMemo(() => mostRecentPastRoute(routes), [routes]);
  const tally = active ? stopTally(active.stops) : null;
  const finishAt = active ? estimateFinish(active) : null;

  const firstName = profile.name?.split(' ')[0] || 'there';
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={!hydrated} onRefresh={refreshRoutes} tintColor={t.teal} />}
    >
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-ink text-[19px] font-bold">
          {greeting}, {firstName}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: t.success }} />
          <Text className="text-ink-muted text-[12.5px]">Online</Text>
        </View>
      </View>

      {active && tally ? (
        <View
          style={{
            borderRadius: 20,
            padding: 18,
            backgroundColor: t.tealDeep,
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 8 },
          }}
        >
          <Text className="text-white/85 text-[11px] font-bold uppercase tracking-wide">Today &middot; {active.name}</Text>
          <View className="flex-row items-center gap-3.5 mt-2.5">
            <ProgressRing percent={tally.total ? tally.done / tally.total : 0} color="#ffffff" track="rgba(255,255,255,0.28)" />
            <View>
              <Text className="text-white text-[22px] font-extrabold">
                {tally.done}
                <Text className="text-white/70 font-semibold text-[15px]"> / {tally.total} stops</Text>
              </Text>
              <Text className="text-white/90 text-[12px] mt-0.5">
                ETA finish <Text className="font-bold">{finishAt ? formatTime(finishAt) : '—'}</Text>
              </Text>
            </View>
          </View>
          <View className="mt-4">
            <Button
              label="Continue delivery"
              fullWidth
              onPress={() => router.push(`/deliver/${active.id}`)}
              accessibilityLabel="Continue delivery"
            />
          </View>
        </View>
      ) : (
        <Card className="items-center py-8">
          <EmptyState
            icon="route"
            title="No route in progress. Start a new route or reuse a previous day to begin."
            actionLabel="Create your first route"
            onAction={() => router.push('/new-route')}
          />
          <View className="mt-2">
            <Button label="Load Ottawa demo data" variant="secondary" onPress={loadDemoData} icon="sync" />
          </View>
        </Card>
      )}

      {!active && routes.length > 0 ? (
        <View className="mt-3.5">
          <Button label="+ New route" variant="secondary" fullWidth onPress={() => router.push('/new-route')} />
        </View>
      ) : null}

      {reuseCandidate ? (
        <>
          <Text className="text-ink-faint text-[10.5px] font-bold uppercase tracking-wide mt-4 mb-2">Repeat a day</Text>
          <Card className="flex-row items-center justify-between">
            <View>
              <Text className="text-ink text-[13.5px] font-bold">{reuseCandidate.name}</Text>
              <Text className="text-ink-muted text-[11.5px] mt-0.5">{reuseCandidate.stops.length} stops</Text>
            </View>
            <View className="flex-row gap-2">
              <Button label="Reuse" size="sm" onPress={() => router.push('/new-route')} />
              <Button label="View" size="sm" variant="secondary" onPress={() => router.push(`/route/${reuseCandidate.id}`)} />
            </View>
          </Card>
        </>
      ) : null}

      {pendingCount > 0 ? (
        <View className="flex-row items-center justify-between bg-amber-tint rounded-xl px-3 py-2.5 mt-4">
          <Text className="text-amber text-[12.5px] font-bold flex-shrink">
            {pendingCount} pending update{pendingCount === 1 ? '' : 's'}
          </Text>
          <Button label="Sync" size="sm" loading={syncing} onPress={handleSync} />
        </View>
      ) : null}

      {routes.length === 0 && !active ? null : (
        <View className="flex-row items-center gap-1.5 mt-6 opacity-70">
          <Icon name="cloud" size={14} color={t.inkFaint} />
          <Text className="text-ink-faint text-[11.5px]">
            {isSupabaseConfigured() ? 'Local-first · tap Sync to push to the cloud' : 'Synced locally · cloud sync coming later'}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
