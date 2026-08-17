import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { runMigrations } from '../lib/db';
import { listRoutes, pendingQueueCount, seedDemoRoute } from '../lib/repo';
import type { Profile, RoutePlan } from '../lib/types';
import type { AuthSession } from '../lib/auth';

interface AppState {
  hydrated: boolean;
  session: AuthSession | null;
  profile: Profile;
  routes: RoutePlan[];
  pendingCount: number;
  lastSyncAt: string | null;

  init: () => Promise<void>;
  refreshRoutes: () => Promise<void>;
  loadDemoData: () => Promise<void>;
  completeOnboarding: (p: Partial<Profile>) => void;
  setTheme: (theme: Profile['theme']) => void;
  setSession: (session: AuthSession | null) => void;
  signOut: () => void;
}

const emptyProfile: Profile = {
  name: '',
  vehicle: '',
  onboarded: false,
  theme: 'system',
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      session: null,
      profile: emptyProfile,
      routes: [],
      pendingCount: 0,
      lastSyncAt: null,

      init: async () => {
        await runMigrations();
        await get().refreshRoutes();
        set({ hydrated: true });
      },

      refreshRoutes: async () => {
        const [routes, pendingCount] = await Promise.all([listRoutes(), pendingQueueCount()]);
        set({ routes, pendingCount });
      },

      loadDemoData: async () => {
        await seedDemoRoute();
        await get().refreshRoutes();
      },

      completeOnboarding: (p) => {
        set((s) => ({ profile: { ...s.profile, ...p, onboarded: true } }));
      },

      setTheme: (theme) => {
        set((s) => ({ profile: { ...s.profile, theme } }));
      },

      setSession: (session) => set({ session }),
      signOut: () => set({ session: null }),
    }),
    {
      name: 'routepilot-profile',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ profile: s.profile, session: s.session }),
    }
  )
);

export function activeRoute(routes: RoutePlan[]): RoutePlan | undefined {
  return routes.find((r) => r.status === 'in_progress');
}

export function mostRecentPastRoute(routes: RoutePlan[]): RoutePlan | undefined {
  return routes.find((r) => r.status === 'complete');
}
