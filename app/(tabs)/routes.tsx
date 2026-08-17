import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '../../store/useAppStore';
import { deleteRoute } from '../../lib/repo';
import { useTokens } from '../../lib/theme';
import { stopTally } from '../../lib/timeline';
import { EmptyState } from '../../components/ui/EmptyState';
import { Chip } from '../../components/ui/Chip';

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const router = useRouter();
  const routes = useAppStore((s) => s.routes);
  const refreshRoutes = useAppStore((s) => s.refreshRoutes);
  const [completedOnly, setCompletedOnly] = useState(false);

  const filtered = useMemo(
    () => (completedOnly ? routes.filter((r) => r.status === 'complete') : routes),
    [routes, completedOnly]
  );

  function confirmDelete(id: string, name: string) {
    Alert.alert('Delete route', `Delete "${name}"? This can't be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteRoute(id); await refreshRoutes(); } },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 24 }}>
        <Text className="text-ink text-[19px] font-bold mb-3">Routes</Text>

        <Pressable
          onPress={() => setCompletedOnly((v) => !v)}
          className="self-start px-3 h-8 rounded-full items-center justify-center mb-4"
          style={{ backgroundColor: completedOnly ? t.teal : t.surface2 }}
        >
          <Text style={{ color: completedOnly ? '#fff' : t.inkMuted, fontWeight: '700', fontSize: 12 }}>Completed only</Text>
        </Pressable>

        {filtered.length === 0 ? (
          <EmptyState icon="history" title="No routes match yet. Complete a route to see it here." />
        ) : (
          <View className="gap-2.5">
            {filtered.map((r) => {
              const tally = stopTally(r.stops);
              return (
                <Pressable
                  key={r.id}
                  onPress={() => router.push(`/route/${r.id}`)}
                  className="bg-surface border border-border rounded-2xl p-4"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-ink text-[14.5px] font-bold flex-shrink" numberOfLines={1}>
                      {r.name}
                    </Text>
                    <Chip
                      tone={r.status === 'complete' ? 'success' : r.status === 'in_progress' ? 'warning' : 'neutral'}
                      label={r.status.replace('_', ' ')}
                    />
                  </View>
                  <Text className="text-ink-muted text-[12px] mt-1">
                    {new Date(r.createdAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ·{' '}
                    {tally.total} stops · {tally.delivered} delivered
                    {tally.failed ? ` · ${tally.failed} failed` : ''}
                  </Text>
                  <View className="flex-row gap-4 mt-3">
                    <Pressable onPress={() => router.push('/new-route')}>
                      <Text className="text-teal text-[12.5px] font-bold">Reuse</Text>
                    </Pressable>
                    <Pressable onPress={() => confirmDelete(r.id, r.name)}>
                      <Text className="text-danger text-[12.5px] font-bold">Delete</Text>
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
