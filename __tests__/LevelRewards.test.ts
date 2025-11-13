/**
 * Level Rewards System Tests - Tiered Random System
 * 
 * Tests for the new tiered random unlock system including:
 * - Reward pool validation
 * - Tier system functionality 
 * - Random selection algorithm
 * - Helper functions
 */

import {
    LEVEL_REWARDS,
    REWARD_POOL, // Backward compatibility alias
    getAvailableRewards,
    getAvailableTiers,
    getDefaultRewards,
    getRandomRewardForLevel,
    getRewardsByRarity,
    getRewardsByTier,
    getRewardsByType,
    getUserTier,
    isRewardLevel,
    validateRewardReferences,
    type RewardRarity,
    type RewardTier
} from '../constants/LevelRewards';

describe('Level Rewards Configuration', () => {
  describe('REWARD_POOL validation', () => {
    it('should have at least one reward', () => {
      expect(REWARD_POOL.length).toBeGreaterThan(0);
    });

    it('should have unique IDs for all rewards', () => {
      const ids = REWARD_POOL.map(reward => reward.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have valid reward structures', () => {
      REWARD_POOL.forEach(reward => {
        expect(typeof reward.id).toBe('string');
        expect(typeof reward.name).toBe('string');
        expect(typeof reward.reward_id).toBe('string');
        expect(['theme', 'avatar']).toContain(reward.reward_type);
        expect(['basic', 'advanced', 'premium']).toContain(reward.tier);
        expect(['common', 'rare', 'epic', 'legendary']).toContain(reward.rarity);
      });
    });

    it('should have at least one default reward', () => {
      const defaultRewards = REWARD_POOL.filter(r => r.is_default);
      expect(defaultRewards.length).toBeGreaterThan(0);
    });

    it('should have rewards in all tiers', () => {
      const basicRewards = REWARD_POOL.filter(r => r.tier === 'basic');
      const advancedRewards = REWARD_POOL.filter(r => r.tier === 'advanced');
      const premiumRewards = REWARD_POOL.filter(r => r.tier === 'premium');
      
      expect(basicRewards.length).toBeGreaterThan(0);
      expect(advancedRewards.length).toBeGreaterThan(0);
      expect(premiumRewards.length).toBeGreaterThan(0);
    });

    it('should have both avatar and theme rewards', () => {
      const avatarRewards = REWARD_POOL.filter(r => r.reward_type === 'avatar');
      const themeRewards = REWARD_POOL.filter(r => r.reward_type === 'theme');
      
      expect(avatarRewards.length).toBeGreaterThan(0);
      expect(themeRewards.length).toBeGreaterThan(0);
    });
  });

  describe('Backward compatibility', () => {
    it('should export LEVEL_REWARDS as alias to REWARD_POOL', () => {
      expect(LEVEL_REWARDS).toBe(REWARD_POOL);
    });
  });
});

describe('Tier System Functions', () => {
  describe('getUserTier', () => {
    it('should return basic tier for levels 1-29', () => {
      expect(getUserTier(1)).toBe('basic');
      expect(getUserTier(15)).toBe('basic');
      expect(getUserTier(29)).toBe('basic');
    });

    it('should return advanced tier for levels 30-59', () => {
      expect(getUserTier(30)).toBe('advanced');
      expect(getUserTier(45)).toBe('advanced');
      expect(getUserTier(59)).toBe('advanced');
    });

    it('should return premium tier for levels 60+', () => {
      expect(getUserTier(60)).toBe('premium');
      expect(getUserTier(75)).toBe('premium');
      expect(getUserTier(100)).toBe('premium');
    });
  });

  describe('getAvailableTiers', () => {
    it('should return only basic tier for low levels', () => {
      expect(getAvailableTiers(15)).toEqual(['basic']);
      expect(getAvailableTiers(29)).toEqual(['basic']);
    });

    it('should return basic and advanced for mid levels', () => {
      expect(getAvailableTiers(30)).toEqual(['basic', 'advanced']);
      expect(getAvailableTiers(45)).toEqual(['basic', 'advanced']);
      expect(getAvailableTiers(59)).toEqual(['basic', 'advanced']);
    });

    it('should return all tiers for high levels', () => {
      expect(getAvailableTiers(60)).toEqual(['basic', 'advanced', 'premium']);
      expect(getAvailableTiers(100)).toEqual(['basic', 'advanced', 'premium']);
    });
  });

  describe('getAvailableRewards', () => {
    it('should return only basic tier rewards for low levels', () => {
      const availableRewards = getAvailableRewards(15);
      const tiers = [...new Set(availableRewards.map(r => r.tier))];
      expect(tiers).toEqual(['basic']);
    });

    it('should return basic and advanced rewards for mid levels', () => {
      const availableRewards = getAvailableRewards(35);
      const tiers = [...new Set(availableRewards.map(r => r.tier))].sort();
      expect(tiers).toEqual(['advanced', 'basic']);
    });

    it('should return all tier rewards for high levels', () => {
      const availableRewards = getAvailableRewards(70);
      const tiers = [...new Set(availableRewards.map(r => r.tier))].sort();
      expect(tiers).toEqual(['advanced', 'basic', 'premium']);
    });

    it('should exclude default rewards', () => {
      const availableRewards = getAvailableRewards(50);
      const hasDefaultRewards = availableRewards.some(r => r.is_default);
      expect(hasDefaultRewards).toBe(false);
    });
  });
});

describe('Helper Functions', () => {
  describe('getDefaultRewards', () => {
    it('should return only default rewards', () => {
      const defaultRewards = getDefaultRewards();
      expect(defaultRewards.length).toBeGreaterThan(0);
      defaultRewards.forEach(reward => {
        expect(reward.is_default).toBe(true);
      });
    });
  });

  describe('isRewardLevel', () => {
    it('should return true for levels divisible by 5', () => {
      expect(isRewardLevel(5)).toBe(true);
      expect(isRewardLevel(10)).toBe(true);
      expect(isRewardLevel(15)).toBe(true);
      expect(isRewardLevel(100)).toBe(true);
    });

    it('should return false for levels not divisible by 5', () => {
      expect(isRewardLevel(1)).toBe(false);
      expect(isRewardLevel(3)).toBe(false);
      expect(isRewardLevel(7)).toBe(false);
      expect(isRewardLevel(13)).toBe(false);
    });

    it('should return false for level 0 and negative levels', () => {
      expect(isRewardLevel(0)).toBe(false);
      expect(isRewardLevel(-5)).toBe(false);
    });
  });

  describe('getRewardsByType', () => {
    it('should return only avatar rewards', () => {
      const avatarRewards = getRewardsByType('avatar');
      expect(avatarRewards.length).toBeGreaterThan(0);
      avatarRewards.forEach(reward => {
        expect(reward.reward_type).toBe('avatar');
      });
    });

    it('should return only theme rewards', () => {
      const themeRewards = getRewardsByType('theme');
      expect(themeRewards.length).toBeGreaterThan(0);
      themeRewards.forEach(reward => {
        expect(reward.reward_type).toBe('theme');
      });
    });
  });

  describe('getRewardsByRarity', () => {
    it('should return only common rewards', () => {
      const commonRewards = getRewardsByRarity('common');
      expect(commonRewards.length).toBeGreaterThan(0);
      commonRewards.forEach(reward => {
        expect(reward.rarity).toBe('common');
      });
    });

    it('should work for all rarity types', () => {
      const rarities: RewardRarity[] = ['common', 'rare', 'epic', 'legendary'];
      rarities.forEach(rarity => {
        const rewards = getRewardsByRarity(rarity);
        rewards.forEach(reward => {
          expect(reward.rarity).toBe(rarity);
        });
      });
    });
  });

  describe('getRewardsByTier', () => {
    it('should return only basic tier rewards', () => {
      const basicRewards = getRewardsByTier('basic');
      expect(basicRewards.length).toBeGreaterThan(0);
      basicRewards.forEach(reward => {
        expect(reward.tier).toBe('basic');
      });
    });

    it('should work for all tier types', () => {
      const tiers: RewardTier[] = ['basic', 'advanced', 'premium'];
      tiers.forEach(tier => {
        const rewards = getRewardsByTier(tier);
        expect(rewards.length).toBeGreaterThan(0);
        rewards.forEach(reward => {
          expect(reward.tier).toBe(tier);
        });
      });
    });
  });
});

describe('Random Selection Algorithm', () => {
  describe('getRandomRewardForLevel', () => {
    // Set up a consistent seed for testing
    beforeEach(() => {
      // Mock Math.random to return a predictable sequence
      let seedValue = 0;
      jest.spyOn(Math, 'random').mockImplementation(() => {
        seedValue = (seedValue + 0.1) % 1;
        return seedValue;
      });
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should return null when no rewards are available', () => {
      // Get all possible reward IDs to simulate everything unlocked
      const allRewardIds = REWARD_POOL.map(r => r.id);
      const result = getRandomRewardForLevel(10, allRewardIds);
      expect(result).toBeNull();
    });

    it('should return a reward when rewards are available', () => {
      const result = getRandomRewardForLevel(10, []);
      expect(result).not.toBeNull();
      expect(result?.tier).toBe('basic'); // Level 10 should only have basic tier access
    });

    it('should respect tier restrictions', () => {
      // Level 20 should only have basic tier access
      const result = getRandomRewardForLevel(20, []);
      expect(result?.tier).toBe('basic');
    });

    it('should exclude already unlocked rewards', () => {
      const unlockedIds = ['basic_ocean_theme'];
      const result = getRandomRewardForLevel(10, unlockedIds);
      expect(result?.id).not.toBe('basic_ocean_theme');
    });

    it('should handle higher level tiers', () => {
      // Level 40 should have access to basic and advanced
      const result = getRandomRewardForLevel(40, []);
      expect(['basic', 'advanced']).toContain(result?.tier);
    });
  });
});

describe('Validation Functions', () => {
  describe('validateRewardReferences', () => {
    it('should validate all reward references successfully', () => {
      const validation = validateRewardReferences();
      expect(validation.valid).toBe(true);
      expect(validation.errors).toEqual([]);
    });

    it('should detect invalid references if they exist', () => {
      // This is more of a structural test - if we had invalid references,
      // they should be caught by the validation function
      const validation = validateRewardReferences();
      if (!validation.valid) {
        expect(validation.errors.length).toBeGreaterThan(0);
        validation.errors.forEach(error => {
          expect(typeof error).toBe('string');
        });
      }
    });
  });
});

describe('Edge Cases and Error Handling', () => {
  it('should handle edge case levels gracefully', () => {
    // Very high level
    expect(() => getUserTier(1000)).not.toThrow();
    expect(() => getAvailableRewards(1000)).not.toThrow();
    
    // Level 0
    expect(() => getUserTier(0)).not.toThrow();
    expect(() => getAvailableRewards(0)).not.toThrow();
  });

  it('should handle empty unlock lists', () => {
    expect(() => getRandomRewardForLevel(10, [])).not.toThrow();
  });

  it('should have consistent data types', () => {
    REWARD_POOL.forEach(reward => {
      expect(typeof reward.id).toBe('string');
      expect(typeof reward.name).toBe('string');
      expect(typeof reward.reward_id).toBe('string');
      expect(typeof reward.reward_type).toBe('string');
      expect(typeof reward.tier).toBe('string');
      expect(typeof reward.rarity).toBe('string');
      
      if (reward.description !== undefined) {
        expect(typeof reward.description).toBe('string');
      }
      
      if (reward.is_default !== undefined) {
        expect(typeof reward.is_default).toBe('boolean');
      }
    });
  });
});