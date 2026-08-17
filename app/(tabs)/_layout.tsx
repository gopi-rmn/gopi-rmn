import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAppStore } from '../../store/useAppStore';
import { useTokens } from '../../lib/theme';
import { Icon } from '../../components/ui/Icon';

export default function TabsLayout() {
  const hydrated = useAppStore((s) => s.hydrated);
  const session = useAppStore((s) => s.session);
  const onboarded = useAppStore((s) => s.profile.onboarded);
  const t = useTokens();

  if (!hydrated) {
    return (
      <View className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator color={t.teal} />
      </View>
    );
  }
  if (!session) return <Redirect href="/auth" />;
  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.teal,
        tabBarInactiveTintColor: t.inkFaint,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.border, height: 62, paddingBottom: 10, paddingTop: 8 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Icon name="home" color={color} size={21} />,
          tabBarAccessibilityLabel: 'Home',
        }}
      />
      <Tabs.Screen
        name="new-route"
        options={{
          title: 'New route',
          tabBarIcon: ({ color }) => <Icon name="plus" color={color} size={21} />,
          tabBarAccessibilityLabel: 'New route',
        }}
      />
      <Tabs.Screen
        name="routes"
        options={{
          title: 'Routes',
          tabBarIcon: ({ color }) => <Icon name="history" color={color} size={21} />,
          tabBarAccessibilityLabel: 'Routes and history',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => <Icon name="settings" color={color} size={21} />,
          tabBarAccessibilityLabel: 'Settings',
        }}
      />
    </Tabs>
  );
}
