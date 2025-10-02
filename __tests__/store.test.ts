import { useAuthStore, useUserStore } from '../lib/store';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}));

// Mock Supabase
jest.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
    },
  },
}));

describe('AuthStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useAuthStore.setState({
      userId: undefined,
      isAuthenticated: false,
    });
    jest.clearAllMocks();
  });

  describe('setAuthenticated', () => {
    it('should set user as authenticated with userId', () => {
      const { setAuthenticated } = useAuthStore.getState();

      setAuthenticated(true, 'user-123');

      const state = useAuthStore.getState();
      expect(state.userId).toBe('user-123');
      expect(state.isAuthenticated).toBe(true);
    });

    it('should set user as unauthenticated', () => {
      // First set a user
      useAuthStore.setState({ userId: 'user-123', isAuthenticated: true });
      
      const { setAuthenticated } = useAuthStore.getState();
      setAuthenticated(false);

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      // userId might still be present when just setting authenticated to false
    });

    it('should handle authentication without userId', () => {
      const { setAuthenticated } = useAuthStore.getState();

      setAuthenticated(true);

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.userId).toBeUndefined();
    });
  });
});

describe('UserStore', () => {
  beforeEach(() => {
    // Reset store state before each test
    useUserStore.setState({
      activeProfile: undefined,
      currentHouseholdId: undefined,
      householdProfiles: [],
    });
    jest.clearAllMocks();
  });

  describe('setActiveProfile', () => {
    it('should set active profile and household', () => {
      const mockProfile = {
        id: 'profile-123',
        household_id: 'household-456',
        display_name: 'Test User',
        profile_type: 'parent' as const,
        role: 'admin' as const,
        total_xp: 0,
        current_level: 1,
        created_at: '2025-01-01',
        updated_at: '2025-01-01',
      };

      const { setActiveProfile } = useUserStore.getState();
      setActiveProfile(mockProfile);

      const state = useUserStore.getState();
      expect(state.activeProfile).toEqual(mockProfile);
      expect(state.currentHouseholdId).toBe('household-456');
    });
  });

  describe('setHouseholdProfiles', () => {
    it('should update household profiles list', () => {
      const mockProfiles = [
        {
          id: 'profile-1',
          household_id: 'household-1',
          display_name: 'User 1',
          profile_type: 'parent' as const,
          role: 'admin' as const,
          total_xp: 100,
          current_level: 2,
          created_at: '2025-01-01',
          updated_at: '2025-01-01',
        },
        {
          id: 'profile-2', 
          household_id: 'household-1',
          display_name: 'User 2',
          profile_type: 'kid' as const,
          role: 'member' as const,
          total_xp: 50,
          current_level: 1,
          created_at: '2025-01-01',
          updated_at: '2025-01-01',
        },
      ];

      const { setHouseholdProfiles } = useUserStore.getState();
      setHouseholdProfiles(mockProfiles);

      const state = useUserStore.getState();
      expect(state.householdProfiles).toEqual(mockProfiles);
      expect(state.householdProfiles).toHaveLength(2);
    });
  });

  describe('setCurrentHousehold', () => {
    it('should update current household ID', () => {
      const { setCurrentHousehold } = useUserStore.getState();

      setCurrentHousehold('household-789');

      const state = useUserStore.getState();
      expect(state.currentHouseholdId).toBe('household-789');
    });
  });

  describe('clearUserData', () => {
    it('should clear all user data', () => {
      // Set some user data first
      const mockProfile = {
        id: 'profile-123',
        household_id: 'household-456',
        display_name: 'Test User',
        profile_type: 'parent' as const,
        role: 'admin' as const,
        total_xp: 0,
        current_level: 1,
        created_at: '2025-01-01',
        updated_at: '2025-01-01',
      };

      useUserStore.setState({
        activeProfile: mockProfile,
        currentHouseholdId: 'household-456',
        householdProfiles: [mockProfile],
      });

      const { clearUserData } = useUserStore.getState();
      clearUserData();

      const state = useUserStore.getState();
      expect(state.activeProfile).toBeUndefined();
      expect(state.currentHouseholdId).toBeUndefined();
      expect(state.householdProfiles).toEqual([]);
    });
  });
});