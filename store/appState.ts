import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface Profile {
  id: string;
  household_id: string;
  display_name: string;
  avatar_id?: string;
  avatar_emoji?: string; // Legacy field - remove after migration
  profile_type: 'parent' | 'kid';
  role?: 'admin' | 'member';
  pin_hash?: string;
}

interface Household {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
}

interface AppState {
  // Current session data
  currentHousehold: Household | null;
  currentProfile: Profile | null;
  isAuthenticated: boolean;
  
  // Actions
  setHousehold: (household: Household | null) => void;
  setProfile: (profile: Profile | null) => void;
  setAuthenticated: (authenticated: boolean) => void;
  signOut: () => void;
  
  // Persistence
  _hasHydrated: boolean;
  setHasHydrated: (hasHydrated: boolean) => void;
}

export const useAppState = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentHousehold: null,
      currentProfile: null,
      isAuthenticated: false,
      _hasHydrated: false,

      // Actions
      setHousehold: (household) => {
        set({ currentHousehold: household });
      },

      setProfile: (profile) => {
        set({ 
          currentProfile: profile,
          isAuthenticated: profile !== null 
        });
      },

      setAuthenticated: (authenticated) => {
        set({ isAuthenticated: authenticated });
      },

      signOut: () => {
        set({
          currentHousehold: null,
          currentProfile: null,
          isAuthenticated: false,
        });
      },

      // Hydration tracking
      setHasHydrated: (hasHydrated) => {
        set({ _hasHydrated: hasHydrated });
      },
    }),
    {
      name: 'chores-quest-app-state',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      // Only persist essential data
      partialize: (state) => ({
        currentHousehold: state.currentHousehold,
        currentProfile: state.currentProfile,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Helper hooks for common patterns
export const useCurrentHousehold = () => useAppState((state) => state.currentHousehold);
export const useCurrentProfile = () => useAppState((state) => state.currentProfile);
export const useIsAuthenticated = () => useAppState((state) => state.isAuthenticated);
export const useHasHydrated = () => useAppState((state) => state._hasHydrated);
