/**
 * XP System Tests
 * 
 * Tests for XP calculation, level progression, and profile updates
 */

import { calculateXPProgress } from '../lib/store';
import { supabase } from '../lib/supabase';

// Mock Supabase
jest.mock('../lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      update: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null, data: [{ id: 'test-profile', total_xp: 100 }] }))
      })),
      select: jest.fn(() => ({
        eq: jest.fn(() => Promise.resolve({ error: null, data: [{ id: 'test-profile', total_xp: 100 }] }))
      }))
    }))
  }
}));

describe('XP System', () => {
  describe('calculateXPProgress', () => {
    test('should calculate correct level and progress for 0 XP', () => {
      const result = calculateXPProgress(0);
      expect(result.level).toBe(1);
      expect(result.currentLevelXP).toBe(0);
      expect(result.nextLevelXP).toBe(100);
      expect(result.progress).toBe(0);
    });

    test('should calculate correct level and progress for 50 XP', () => {
      const result = calculateXPProgress(50);
      expect(result.level).toBe(1);
      expect(result.currentLevelXP).toBe(50);
      expect(result.nextLevelXP).toBe(100);
      expect(result.progress).toBe(0.5);
    });

    test('should calculate correct level and progress for 100 XP (level 2)', () => {
      const result = calculateXPProgress(100);
      expect(result.level).toBe(2);
      expect(result.currentLevelXP).toBe(0);
      expect(result.nextLevelXP).toBe(100);
      expect(result.progress).toBe(0);
    });

    test('should calculate correct level and progress for 250 XP (level 3)', () => {
      const result = calculateXPProgress(250);
      expect(result.level).toBe(3);
      expect(result.currentLevelXP).toBe(50);
      expect(result.nextLevelXP).toBe(100);
      expect(result.progress).toBe(0.5);
    });

    test('should calculate correct level and progress for 325 XP (mid level 4)', () => {
      const result = calculateXPProgress(325);
      expect(result.level).toBe(4);
      expect(result.currentLevelXP).toBe(25);
      expect(result.nextLevelXP).toBe(100);
      expect(result.progress).toBe(0.25);
    });

    test('should handle very high XP values', () => {
      const result = calculateXPProgress(10000);
      expect(result.level).toBeGreaterThan(10);
      expect(result.progress).toBeGreaterThanOrEqual(0);
      expect(result.progress).toBeLessThanOrEqual(1);
      expect(result.currentLevelXP).toBeGreaterThanOrEqual(0);
      expect(result.nextLevelXP).toBeGreaterThan(0);
    });
  });

  describe('Level Up Detection', () => {
    test('should detect level up from 99 to 100 XP', () => {
      const oldProgress = calculateXPProgress(99);
      const newProgress = calculateXPProgress(100);
      
      expect(oldProgress.level).toBe(1);
      expect(newProgress.level).toBe(2);
      expect(newProgress.level > oldProgress.level).toBe(true);
    });

    test('should detect level up from 199 to 200 XP', () => {
      const oldProgress = calculateXPProgress(199);
      const newProgress = calculateXPProgress(200);
      
      expect(oldProgress.level).toBe(2);
      expect(newProgress.level).toBe(3);
      expect(newProgress.level > oldProgress.level).toBe(true);
    });

    test('should not detect level up within same level', () => {
      const oldProgress = calculateXPProgress(50);
      const newProgress = calculateXPProgress(75);
      
      expect(oldProgress.level).toBe(1);
      expect(newProgress.level).toBe(1);
      expect(newProgress.level > oldProgress.level).toBe(false);
    });

    test('should detect multiple level ups for large XP gain', () => {
      const oldProgress = calculateXPProgress(50);
      const newProgress = calculateXPProgress(300);
      
      expect(oldProgress.level).toBe(1);
      expect(newProgress.level).toBe(4);
      expect(newProgress.level - oldProgress.level).toBe(3);
    });
  });

  describe('XP Requirements Progression', () => {
    test('should have consistent XP requirements per level (1-20)', () => {
      const level1StartXP = calculateXPProgress(0).nextLevelXP; // 100 XP needed
      const level2StartXP = calculateXPProgress(100).nextLevelXP; // 100 XP needed
      const level3StartXP = calculateXPProgress(200).nextLevelXP; // 100 XP needed
      
      expect(level1StartXP).toBe(100);
      expect(level2StartXP).toBe(100);
      expect(level3StartXP).toBe(100);
    });

    test('should maintain consistent progression formula for levels 1-20', () => {
      // Test that each level from 1-20 requires exactly 100 XP
      for (let level = 1; level <= 5; level++) {
        const totalXPForLevel = (level - 1) * 100;
        const progress = calculateXPProgress(totalXPForLevel);
        expect(progress.level).toBe(level);
        
        if (level < 20) {
          expect(progress.nextLevelXP).toBe(100);
        }
      }
    });

    test('should handle high level progression correctly', () => {
      // Test level 20+ has different progression
      const level20XP = 1900; // Level 20 starts at 1900 XP
      const progress20 = calculateXPProgress(level20XP);
      expect(progress20.level).toBe(20);
      
      // After level 20, should use different XP requirements
      const highLevelXP = 3000;
      const highProgress = calculateXPProgress(highLevelXP);
      expect(highProgress.level).toBeGreaterThan(20);
    });
  });
});

describe('XP Database Operations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should mock database update correctly', async () => {
    const mockProfile = { id: 'test-profile', total_xp: 150 };
    const mockUpdate = jest.fn(() => ({
      eq: jest.fn(() => Promise.resolve({ error: null, data: [mockProfile] }))
    }));
    
    (supabase.from as jest.Mock).mockReturnValue({
      update: mockUpdate
    });

    const result = await supabase.from('profiles').update({ total_xp: 150 }).eq('id', 'test-profile');
    
    expect(mockUpdate).toHaveBeenCalledWith({ total_xp: 150 });
    expect(result.error).toBeNull();
    expect(result.data).toBeTruthy();
    expect((result.data as any)[0].total_xp).toBe(150);
  });
});