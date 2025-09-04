import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Profile } from './supabase'; // Changed from HouseholdMember to Profile

// Auth state
interface AuthState {
  isAuthenticated: boolean;
  userId?: string;
  setAuthenticated: (authenticated: boolean, userId?: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      userId: undefined,
      setAuthenticated: (authenticated: boolean, userId?: string) =>
        set({ isAuthenticated: authenticated, userId }),
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// User/Household state
interface UserState {
  householdProfiles: Profile[]; // Updated name and type
  activeProfile?: Profile; // Updated type
  currentHouseholdId?: string;
  setHouseholdProfiles: (profiles: Profile[]) => void; // Updated parameter type
  setActiveProfile: (profile: Profile) => void; // Updated parameter type
  setCurrentHousehold: (householdId: string) => void;
  clearUserData: () => void; // Add clear function
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      householdProfiles: [],
      activeProfile: undefined,
      currentHouseholdId: undefined,
      setHouseholdProfiles: (profiles: Profile[]) => 
        set({ householdProfiles: profiles }),
      setActiveProfile: (profile: Profile) => 
        set({ activeProfile: profile, currentHouseholdId: profile.household_id }),
      setCurrentHousehold: (householdId: string) => 
        set({ currentHouseholdId: householdId }),
      clearUserData: () => 
        set({ householdProfiles: [], activeProfile: undefined, currentHouseholdId: undefined }),
    }),
    {
      name: 'user-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// App settings
interface AppState {
  theme: 'light' | 'dark' | 'system';
  kidMode: boolean;
  notifications: boolean;
  soundEffects: boolean;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setKidMode: (kidMode: boolean) => void;
  setNotifications: (notifications: boolean) => void;
  setSoundEffects: (soundEffects: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'system',
      kidMode: false,
      notifications: true,
      soundEffects: true,
      setTheme: (theme) => set({ theme }),
      setKidMode: (kidMode) => set({ kidMode }),
      setNotifications: (notifications) => set({ notifications }),
      setSoundEffects: (soundEffects) => set({ soundEffects }),
    }),
    {
      name: 'app-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// XP and level calculations (app-managed)
export const XP_PER_CHORE = 10;
export const XP_PER_LEVEL_BASE = 100;

export const calculateLevel = (totalXP: number): number => {
  // Simple progression: Level 1-20 = 100 XP each, then scaling
  if (totalXP < 2000) {
    return Math.floor(totalXP / XP_PER_LEVEL_BASE) + 1;
  } else {
    // After level 20, XP requirements increase
    const baseXP = 2000;
    const extraXP = totalXP - baseXP;
    const extraLevels = Math.floor(extraXP / 150); // 150 XP per level after 20
    return 20 + extraLevels;
  }
};

export const getXPForLevel = (level: number): number => {
  if (level <= 20) {
    return (level - 1) * XP_PER_LEVEL_BASE;
  } else {
    return 2000 + ((level - 20) * 150);
  }
};

export const getXPForNextLevel = (level: number): number => {
  return getXPForLevel(level + 1);
};

export const calculateXPProgress = (totalXP: number): {
  level: number;
  currentLevelXP: number;
  nextLevelXP: number;
  progress: number;
} => {
  const level = calculateLevel(totalXP);
  const currentLevelXP = getXPForLevel(level);
  const nextLevelXP = getXPForNextLevel(level);
  const progress = (totalXP - currentLevelXP) / (nextLevelXP - currentLevelXP);
  
  return {
    level,
    currentLevelXP: totalXP - currentLevelXP,
    nextLevelXP: nextLevelXP - currentLevelXP,
    progress: Math.max(0, Math.min(1, progress)),
  };
};
