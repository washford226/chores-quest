/**
 * Tests for rewards query hooks
 */

import {
    useApproveRedemption,
    useCreateReward,
    useHouseholdRewards,
    useRedeemReward,
    useRewardRedemptions
} from '../lib/queries';

// Mock TanStack Query hooks
jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(() => ({
    invalidateQueries: jest.fn(),
  })),
}));

// Mock the store
jest.mock('../lib/store', () => ({
  useAuthStore: jest.fn(() => ({
    userId: 'mock-user-id',
  })),
  useUserStore: jest.fn(() => ({
    activeProfile: { id: 'mock-profile-id', display_name: 'Test User' },
  })),
}));

// Mock Supabase
jest.mock('../lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            order: jest.fn(() => ({
              single: jest.fn(),
            })),
          })),
        })),
      })),
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
      update: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            select: jest.fn(() => ({
              single: jest.fn(),
            })),
          })),
        })),
      })),
    })),
  },
}));

describe('Rewards Query Hooks', () => {
  describe('Hook exports', () => {
    test('useHouseholdRewards hook should be defined', () => {
      expect(useHouseholdRewards).toBeDefined();
      expect(typeof useHouseholdRewards).toBe('function');
    });

    test('useCreateReward hook should be defined', () => {
      expect(useCreateReward).toBeDefined();
      expect(typeof useCreateReward).toBe('function');
    });

    test('useRedeemReward hook should be defined', () => {
      expect(useRedeemReward).toBeDefined();
      expect(typeof useRedeemReward).toBe('function');
    });

    test('useRewardRedemptions hook should be defined', () => {
      expect(useRewardRedemptions).toBeDefined();
      expect(typeof useRewardRedemptions).toBe('function');
    });

    test('useApproveRedemption hook should be defined', () => {
      expect(useApproveRedemption).toBeDefined();
      expect(typeof useApproveRedemption).toBe('function');
    });
  });

  describe('Hook functionality', () => {
    test('hooks can be called with parameters', () => {
      // These tests just verify the hooks can be instantiated
      // without throwing errors (they'll return mocked results)
      expect(() => useHouseholdRewards('test-household-id')).not.toThrow();
      expect(() => useCreateReward('test-household-id')).not.toThrow();
      expect(() => useRedeemReward('test-household-id')).not.toThrow();
      expect(() => useRewardRedemptions('test-household-id')).not.toThrow();
      expect(() => useApproveRedemption('test-household-id')).not.toThrow();
    });

    test('hooks can be called without parameters', () => {
      // Testing optional parameter handling
      expect(() => useHouseholdRewards()).not.toThrow();
      expect(() => useCreateReward()).not.toThrow();
      expect(() => useRedeemReward()).not.toThrow();
      expect(() => useRewardRedemptions()).not.toThrow();
      expect(() => useApproveRedemption()).not.toThrow();
    });
  });
});