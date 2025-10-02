/**
 * Rewards System Tests
 * 
 * Tests for rewards filtering, availability, and redemption logic
 */

import { calculateXPProgress } from '../lib/store';

describe('Rewards System', () => {
  // Mock rewards data for testing
  const mockRewards = [
    {
      id: 'reward-1',
      title: 'Small Treat',
      description: 'A small reward',
      reward_type: 'points' as const,
      points_required: 50,
      household_id: 'test-household'
    },
    {
      id: 'reward-2',
      title: 'Medium Prize',
      description: 'A medium reward',
      reward_type: 'points' as const,
      points_required: 150,
      household_id: 'test-household'
    },
    {
      id: 'reward-3',
      title: 'Big Reward',
      description: 'A big reward',
      reward_type: 'points' as const,
      points_required: 500,
      household_id: 'test-household'
    },
    {
      id: 'reward-4',
      title: 'Achievement Badge',
      description: 'A level-based reward',
      reward_type: 'level' as const,
      level_required: 3,
      household_id: 'test-household'
    },
    {
      id: 'reward-5',
      title: 'Master Badge',
      description: 'A high level reward',
      reward_type: 'level' as const,
      level_required: 10,
      household_id: 'test-household'
    }
  ];

  describe('Points-based Rewards Filtering', () => {
    test('should show no rewards for 0 XP', () => {
      const userXP = 0;
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      expect(availableRewards).toHaveLength(0);
    });

    test('should show one reward for 50 XP', () => {
      const userXP = 50;
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      expect(availableRewards).toHaveLength(1);
      expect(availableRewards[0].title).toBe('Small Treat');
    });

    test('should show two rewards for 150 XP', () => {
      const userXP = 150;
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      expect(availableRewards).toHaveLength(2);
      expect(availableRewards.map(r => r.title)).toContain('Small Treat');
      expect(availableRewards.map(r => r.title)).toContain('Medium Prize');
    });

    test('should show all point rewards for high XP', () => {
      const userXP = 1000;
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      expect(availableRewards).toHaveLength(3);
      expect(availableRewards.map(r => r.title)).toContain('Small Treat');
      expect(availableRewards.map(r => r.title)).toContain('Medium Prize');
      expect(availableRewards.map(r => r.title)).toContain('Big Reward');
    });

    test('should handle edge case: exactly at threshold', () => {
      const userXP = 150; // Exactly at Medium Prize threshold
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      expect(availableRewards).toHaveLength(2);
      expect(availableRewards.some(r => r.title === 'Medium Prize')).toBe(true);
    });

    test('should handle edge case: just below threshold', () => {
      const userXP = 149; // Just below Medium Prize threshold
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      expect(availableRewards).toHaveLength(1);
      expect(availableRewards.some(r => r.title === 'Medium Prize')).toBe(false);
      expect(availableRewards[0].title).toBe('Small Treat');
    });
  });

  describe('Level-based Rewards Filtering', () => {
    test('should show no level rewards for level 1', () => {
      const userLevel = 1;
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'level' && userLevel >= (reward.level_required || 0)
      );
      
      expect(availableRewards).toHaveLength(0);
    });

    test('should show Achievement Badge for level 3', () => {
      const userLevel = 3;
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'level' && userLevel >= (reward.level_required || 0)
      );
      
      expect(availableRewards).toHaveLength(1);
      expect(availableRewards[0].title).toBe('Achievement Badge');
    });

    test('should show both level rewards for level 10', () => {
      const userLevel = 10;
      const availableRewards = mockRewards.filter(reward => 
        reward.reward_type === 'level' && userLevel >= (reward.level_required || 0)
      );
      
      expect(availableRewards).toHaveLength(2);
      expect(availableRewards.map(r => r.title)).toContain('Achievement Badge');
      expect(availableRewards.map(r => r.title)).toContain('Master Badge');
    });
  });

  describe('Combined XP and Level Rewards', () => {
    test('should show correct combined rewards for 250 XP (level 3)', () => {
      const userXP = 250;
      const userLevel = calculateXPProgress(userXP).level;
      
      const pointRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      const levelRewards = mockRewards.filter(reward => 
        reward.reward_type === 'level' && userLevel >= (reward.level_required || 0)
      );
      
      const totalRewards = [...pointRewards, ...levelRewards];
      
      expect(userLevel).toBe(3);
      expect(pointRewards).toHaveLength(2); // Small Treat + Medium Prize
      expect(levelRewards).toHaveLength(1); // Achievement Badge
      expect(totalRewards).toHaveLength(3);
    });

    test('should handle high XP with multiple rewards', () => {
      const userXP = 5000; // Very high XP
      const userLevel = calculateXPProgress(userXP).level;
      
      const pointRewards = mockRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      const levelRewards = mockRewards.filter(reward => 
        reward.reward_type === 'level' && userLevel >= (reward.level_required || 0)
      );
      
      expect(userLevel).toBeGreaterThan(10);
      expect(pointRewards).toHaveLength(3); // All point rewards
      expect(levelRewards).toHaveLength(2); // All level rewards
    });
  });

  describe('Reward Threshold Calculations', () => {
    test('should correctly identify next available reward', () => {
      const userXP = 75; // Between Small Treat (50) and Medium Prize (150)
      
      const nextPointReward = mockRewards
        .filter(reward => reward.reward_type === 'points' && userXP < (reward.points_required || 0))
        .sort((a, b) => (a.points_required || 0) - (b.points_required || 0))[0];
      
      expect(nextPointReward.title).toBe('Medium Prize');
      expect(nextPointReward.points_required).toBe(150);
    });

    test('should calculate XP needed for next reward', () => {
      const userXP = 75;
      const nextReward = mockRewards
        .filter(reward => reward.reward_type === 'points' && userXP < (reward.points_required || 0))
        .sort((a, b) => (a.points_required || 0) - (b.points_required || 0))[0];
      
      const xpNeeded = (nextReward.points_required || 0) - userXP;
      
      expect(xpNeeded).toBe(75); // 150 - 75 = 75
    });

    test('should handle case when all rewards are available', () => {
      const userXP = 1000;
      
      const nextPointReward = mockRewards
        .filter(reward => reward.reward_type === 'points' && userXP < (reward.points_required || 0))
        .sort((a, b) => (a.points_required || 0) - (b.points_required || 0))[0];
      
      expect(nextPointReward).toBeUndefined();
    });
  });

  describe('Reward Data Validation', () => {
    test('should handle rewards with missing points_required', () => {
      const rewardWithoutPoints = {
        ...mockRewards[0],
        points_required: undefined
      };
      
      const userXP = 100;
      const isAvailable = userXP >= (rewardWithoutPoints.points_required || 0);
      
      expect(isAvailable).toBe(true); // Should default to 0
    });

    test('should handle rewards with missing level_required', () => {
      const rewardWithoutLevel = {
        ...mockRewards[3],
        level_required: undefined
      };
      
      const userLevel = 5;
      const isAvailable = userLevel >= (rewardWithoutLevel.level_required || 0);
      
      expect(isAvailable).toBe(true); // Should default to 0
    });

    test('should handle empty rewards array', () => {
      const emptyRewards: any[] = [];
      const userXP = 100;
      
      const availableRewards = emptyRewards.filter(reward => 
        reward.reward_type === 'points' && userXP >= (reward.points_required || 0)
      );
      
      expect(availableRewards).toHaveLength(0);
    });
  });

  describe('Reward Unlocking Scenarios', () => {
    test('should detect when new reward becomes available', () => {
      const oldXP = 45;
      const newXP = 55;
      
      const oldAvailable = mockRewards.filter(reward => 
        reward.reward_type === 'points' && oldXP >= (reward.points_required || 0)
      );
      
      const newAvailable = mockRewards.filter(reward => 
        reward.reward_type === 'points' && newXP >= (reward.points_required || 0)
      );
      
      expect(oldAvailable).toHaveLength(0);
      expect(newAvailable).toHaveLength(1);
      expect(newAvailable[0].title).toBe('Small Treat');
      
      // Detect newly unlocked reward
      const newlyUnlocked = newAvailable.filter(reward => 
        !oldAvailable.some(oldReward => oldReward.id === reward.id)
      );
      
      expect(newlyUnlocked).toHaveLength(1);
      expect(newlyUnlocked[0].title).toBe('Small Treat');
    });

    test('should detect multiple rewards unlocked in one action', () => {
      const oldXP = 40;
      const newXP = 200; // Jump that unlocks multiple rewards
      
      const oldAvailable = mockRewards.filter(reward => 
        reward.reward_type === 'points' && oldXP >= (reward.points_required || 0)
      );
      
      const newAvailable = mockRewards.filter(reward => 
        reward.reward_type === 'points' && newXP >= (reward.points_required || 0)
      );
      
      expect(oldAvailable).toHaveLength(0);
      expect(newAvailable).toHaveLength(2);
      
      const newlyUnlocked = newAvailable.filter(reward => 
        !oldAvailable.some(oldReward => oldReward.id === reward.id)
      );
      
      expect(newlyUnlocked).toHaveLength(2);
      expect(newlyUnlocked.map(r => r.title)).toContain('Small Treat');
      expect(newlyUnlocked.map(r => r.title)).toContain('Medium Prize');
    });
  });
});