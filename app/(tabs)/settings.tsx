import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';

import { useAppStore } from '../../store/useAppStore';
import { useTokens } from '../../lib/theme';
import { isSupabaseConfigured } from '../../lib/supabase';
import { syncNow } from '../../lib/sync';
import { ComingLater } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-6">
      <Text className="text-ink-faint text-[10.5px] font-bold uppercase tracking-wide mb-2">{title}</Text>
      <View className="gap-2">{children}</View>
    </View>
  );
}

function Row({ label, value, onPress }: { label: string; value?: string; onPress?: () => void }) {
  const t = useTokens();
  const content = (
    <View className="flex-row items-center justify-between bg-surface border border-border rounded-xl px-3.5 py-3">
      <Text style={{ color: t.ink, fontSize: 13.5, fontWeight: '600' }}>{label}</Text>
      {value ? <Text style={{ color: t.inkMuted, fontSize: 13 }}>{value}</Text> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export default function Settings() {
  const insets = useSafeAreaInsets();
  const t = useTokens();
  const profile = useAppStore((s) => s.profile);
  const session = useAppStore((s) => s.session);
  const setTheme = useAppStore((s) => s.setTheme);
  const signOut = useAppStore((s) => s.signOut);
  const loadDemoData = useAppStore((s) => s.loadDemoData);
  const pendingCount = useAppStore((s) => s.pendingCount);
  const refreshRoutes = useAppStore((s) => s.refreshRoutes);
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    if (!isSupabaseConfigured()) {
      await refreshRoutes();
      return;
    }
    setSyncing(true);
    const result = await syncNow();
    setSyncing(false);
    Alert.alert(result.ok ? 'Synced' : "Couldn't sync", result.ok ? `${result.pushed ?? 0} route(s) pushed.` : result.reason ?? 'Try again later.');
    await refreshRoutes();
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 40 }}>
        <Text className="text-ink text-[19px] font-bold mb-4">Settings</Text>

        <Section title="Profile">
          <Row label="Name" value={profile.name || '—'} />
          <Row label="Vehicle" value={profile.vehicle || '—'} />
          <Row label="Home base" value={profile.homeBase?.label ?? 'Not set'} />
          <Row label="Email" value={session?.email ?? '—'} />
        </Section>

        <Section title="Appearance">
          <View className="flex-row gap-2">
            {(['light', 'dark', 'system'] as const).map((mode) => (
              <Pressable
                key={mode}
                onPress={() => setTheme(mode)}
                className="flex-1 h-10 rounded-xl items-center justify-center"
                style={{ backgroundColor: profile.theme === mode ? t.teal : t.surface2 }}
              >
                <Text style={{ color: profile.theme === mode ? '#fff' : t.inkMuted, fontWeight: '700', fontSize: 12.5, textTransform: 'capitalize' }}>
                  {mode}
                </Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="Navigation">
          <Row label="Preferred maps app" value="Google" />
          <ComingLater label="Avoid highways / avoid tolls" />
        </Section>

        <Section title="Organization">
          <ComingLater label="Manage delivery zones" />
          <ComingLater label="Manage vehicle positions" />
          <ComingLater label="Manage templates" />
        </Section>

        <Section title="Learning & privacy">
          <ComingLater label="Pattern learning controls" />
          <ComingLater label="Clear learned history" />
        </Section>

        <Section title="Data">
          <Row label="Pending updates" value={String(pendingCount)} onPress={refreshRoutes} />
          <Row label="Cloud sync" value={isSupabaseConfigured() ? 'Configured' : 'Not configured'} />
          <Button label="Sync now" variant="secondary" loading={syncing} onPress={handleSync} />
          <Button label="Load Ottawa demo data" variant="secondary" onPress={loadDemoData} />
        </Section>

        <Section title="About">
          <Row label="Version" value={Constants.expoConfig?.version ?? '1.0.0'} />
          <Row label="Support" value="support@routepilot.app" />
        </Section>

        <View className="mt-2">
          <Button
            label="Sign out"
            variant="secondary"
            fullWidth
            onPress={() => Alert.alert('Sign out?', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: signOut }])}
          />
        </View>
      </ScrollView>
    </View>
  );
}
