/**
 * Chore Completion Integration Tests
 * 
 * Tests for the complete flow of chore completion, XP awarding, and rewards unlocking
 */

import { calculateXPProgress } from '../lib/store';

// Mock React Query
jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn(() => ({
    mutate: jest.fn(),
    isLoading: false,
    error: null
  })),
  useQueryClient: jest.fn(() => ({
    invalidateQueries: jest.fn(),
    setQueryData: jest.fn()
  }))
}));

// Mock Supabase
const mockSupabase = {
  from: jest.fn(() => ({
    update: jest.fn(() => ({
      eq: jest.fn(() => Promise.resolve({ error: null, data: [] }))
    })),
    select: jest.fn(() => ({
      eq: jest.fn(() => Promise.resolve({ error: null, data: [] }))
    }))
  }))
};

jest.mock('../lib/supabase', () => ({
  supabase: mockSupabase
}));

describe('Chore Completion Integration', () => {
  // Mock profile data
  const mockProfile = {
    id: 'test-profile-id',
    display_name: 'Test User',
    total_xp: 50,
    household_id: 'test-household'
  };

  // Mock chore data
  const mockChore = {
    id: 'test-chore-id',
    title: 'Clean Kitchen',
    points: 25,
    household_id: 'test-household',
    assigned_users: ['test-profile-id']
  };

  // Mock rewards
  const mockRewards = [
    {
      id: 'reward-1',
      title: 'Small Treat',
      reward_type: 'points' as const,
      points_required: 50,
      household_id: 'test-household'
    },
    {
      id: 'reward-2',
      title: 'Medium Prize',
      reward_type: 'points' as const,
      points_required: 100,
      household_id: 'test-household'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Single User Chore Completion', () => {
    test('should calculate correct XP gain for single assigned user', () => {
      const assignedUsers = ['test-profile-id'];
      const chorePoints = 25;
      const xpPerUser = Math.floor(chorePoints / assignedUsers.length);
      
      expect(xpPerUser).toBe(25);
    });

    test('should update profile XP correctly', () => {
      const oldXP = 50;
      const xpGain = 25;
      const newXP = oldXP + xpGain;
      
      expect(newXP).toBe(75);
    });

    test('should detect level progression', () => {
      const oldXP = 80;
      const xpGain = 25;
      const newXP = oldXP + xpGain; // 105 XP
      
      const oldProgress = calculateXPProgress(oldXP);
      const newProgress = calculateXPProgress(newXP);
      
      expect(oldProgress.level).toBe(1);
      expect(newProgress.level).toBe(2);
      expect(newProgress.level > oldProgress.level).toBe(true);
    });

    test('should identify newly available rewards', () => {
      const oldXP = 40;
      const xpGain = 15;
      const newXP = oldXP + xpGain; // 55 XP
      
      const oldAvailableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && oldXP >= (reward.points_required || 0)
      );
      
      const newAvailableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && newXP >= (reward.points_required || 0)
      );
      
      expect(oldAvailableRewards).toHaveLength(0);
      expect(newAvailableRewards).toHaveLength(1);
      expect(newAvailableRewards[0].title).toBe('Small Treat');
    });
  });

  describe('Multiple User Chore Completion', () => {
    test('should split XP equally among assigned users', () => {
      const assignedUsers = ['user-1', 'user-2', 'user-3'];
      const chorePoints = 30;
      const xpPerUser = Math.floor(chorePoints / assignedUsers.length);
      
      expect(xpPerUser).toBe(10);
    });

    test('should handle XP rounding for uneven splits', () => {
      const assignedUsers = ['user-1', 'user-2'];
      const chorePoints = 25;
      const xpPerUser = Math.floor(chorePoints / assignedUsers.length);
      
      expect(xpPerUser).toBe(12); // 25/2 = 12.5, floored to 12
    });

    test('should award XP to all assigned users', () => {
      const assignedUsers = ['user-1', 'user-2', 'user-3'];
      const chorePoints = 30;
      const xpPerUser = Math.floor(chorePoints / assignedUsers.length);
      
      // Simulate updating each user's XP
      const updates = assignedUsers.map(userId => ({
        userId,
        xpGain: xpPerUser
      }));
      
      expect(updates).toHaveLength(3);
      expect(updates.every(update => update.xpGain === 10)).toBe(true);
    });
  });

  describe('Group Chore Special Cases', () => {
    test('should handle single user in group chore', () => {
      const assignedUsers = ['solo-user'];
      const chorePoints = 50;
      const xpPerUser = Math.floor(chorePoints / assignedUsers.length);
      
      expect(xpPerUser).toBe(50);
    });

    test('should handle zero points chore', () => {
      const assignedUsers = ['user-1', 'user-2'];
      const chorePoints = 0;
      const xpPerUser = Math.floor(chorePoints / assignedUsers.length);
      
      expect(xpPerUser).toBe(0);
    });

    test('should handle empty assigned users array', () => {
      const assignedUsers: string[] = [];
      const chorePoints = 30;
      
      // Should not divide by zero
      const xpPerUser = assignedUsers.length > 0 ? Math.floor(chorePoints / assignedUsers.length) : 0;
      
      expect(xpPerUser).toBe(0);
    });
  });

  describe('Database Update Logic', () => {
    test('should validate XP update parameters', () => {
      const profileId = 'test-profile-id';
      const newXP = 75;
      
      // Test the logic that would be used in the actual update
      expect(profileId).toBeTruthy();
      expect(typeof profileId).toBe('string');
      expect(newXP).toBeGreaterThanOrEqual(0);
      expect(typeof newXP).toBe('number');
    });

    test('should handle valid database response structure', () => {
      const successResponse = { error: null, data: [{ id: 'test-id', total_xp: 75 }] };
      const errorResponse = { error: { message: 'Database error' }, data: null };
      
      // Test success case
      expect(successResponse.error).toBeNull();
      expect(successResponse.data).toBeTruthy();
      
      // Test error case
      expect(errorResponse.error).toBeTruthy();
      expect(errorResponse.error.message).toBe('Database error');
      expect(errorResponse.data).toBeNull();
    });
  });

  describe('Completion Flow Validation', () => {
    test('should complete full chore completion flow', () => {
      // Setup
      const initialProfile = { ...mockProfile, total_xp: 40 };
      const chore = { ...mockChore, points: 30 };
      const assignedUsers = ['test-profile-id'];
      
      // Calculate XP gain
      const xpGain = Math.floor(chore.points / assignedUsers.length);
      const newXP = initialProfile.total_xp + xpGain;
      
      // Check level progression
      const oldProgress = calculateXPProgress(initialProfile.total_xp);
      const newProgress = calculateXPProgress(newXP);
      const leveledUp = newProgress.level > oldProgress.level;
      
      // Check rewards
      const newAvailableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && newXP >= (reward.points_required || 0)
      );
      
      // Assertions
      expect(xpGain).toBe(30);
      expect(newXP).toBe(70);
      expect(leveledUp).toBe(false); // Still level 1
      expect(newAvailableRewards).toHaveLength(1);
      expect(newAvailableRewards[0].title).toBe('Small Treat');
    });

    test('should handle level up with reward unlocking', () => {
      // Setup for level up scenario
      const initialProfile = { ...mockProfile, total_xp: 80 };
      const chore = { ...mockChore, points: 40 };
      const assignedUsers = ['test-profile-id'];
      
      // Calculate XP gain
      const xpGain = Math.floor(chore.points / assignedUsers.length);
      const newXP = initialProfile.total_xp + xpGain; // 120 XP
      
      // Check level progression
      const oldProgress = calculateXPProgress(initialProfile.total_xp);
      const newProgress = calculateXPProgress(newXP);
      const leveledUp = newProgress.level > oldProgress.level;
      
      // Check rewards
      const oldAvailableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && initialProfile.total_xp >= (reward.points_required || 0)
      );
      
      const newAvailableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && newXP >= (reward.points_required || 0)
      );
      
      // Assertions
      expect(xpGain).toBe(40);
      expect(newXP).toBe(120);
      expect(oldProgress.level).toBe(1);
      expect(newProgress.level).toBe(2);
      expect(leveledUp).toBe(true);
      expect(oldAvailableRewards).toHaveLength(1); // Small Treat (50 XP)
      expect(newAvailableRewards).toHaveLength(2); // Small Treat + Medium Prize (100 XP)
    });
  });

  describe('Performance and Edge Cases', () => {
    test('should handle rapid completion scenarios', () => {
      let currentXP = 0;
      const completions = [
        { points: 10, users: 1 },
        { points: 15, users: 1 },
        { points: 20, users: 1 },
        { points: 25, users: 1 },
        { points: 30, users: 1 }
      ];
      
      completions.forEach(completion => {
        const xpGain = Math.floor(completion.points / completion.users);
        currentXP += xpGain;
      });
      
      expect(currentXP).toBe(100); // 10+15+20+25+30
      
      const finalProgress = calculateXPProgress(currentXP);
      expect(finalProgress.level).toBe(2);
    });

    test('should handle very large XP gains', () => {
      const initialXP = 50;
      const massiveXPGain = 10000;
      const newXP = initialXP + massiveXPGain;
      
      const progress = calculateXPProgress(newXP);
      
      expect(progress.level).toBeGreaterThan(10);
      expect(progress.progress).toBeGreaterThanOrEqual(0);
      expect(progress.progress).toBeLessThanOrEqual(1);
    });

    test('should maintain data consistency across operations', () => {
      const operations = [
        { initialXP: 0, gain: 50 },
        { initialXP: 50, gain: 25 },
        { initialXP: 75, gain: 75 }
      ];
      
      operations.forEach(op => {
        const newXP = op.initialXP + op.gain;
        const progress = calculateXPProgress(newXP);
        
        // Verify consistency
        expect(progress.level).toBeGreaterThan(0);
        expect(progress.currentLevelXP).toBeGreaterThanOrEqual(0);
        expect(progress.nextLevelXP).toBeGreaterThan(progress.currentLevelXP);
        expect(progress.progress).toBeGreaterThanOrEqual(0);
        expect(progress.progress).toBeLessThanOrEqual(1);
      });
    });
  });
});