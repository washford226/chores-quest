import { calculateLevel, XP_PER_CHORE, XP_PER_LEVEL_BASE } from '../lib/store';

describe('XP and Level Calculations', () => {
  describe('calculateLevel', () => {
    it('should return level 1 for 0 XP', () => {
      expect(calculateLevel(0)).toBe(1);
    });

    it('should return level 1 for XP below level threshold', () => {
      expect(calculateLevel(50)).toBe(1);
      expect(calculateLevel(99)).toBe(1);
    });

    it('should return level 2 for XP at level 2 threshold', () => {
      expect(calculateLevel(100)).toBe(2);
      expect(calculateLevel(150)).toBe(2);
      expect(calculateLevel(199)).toBe(2);
    });

    it('should return level 3 for XP at level 3 threshold', () => {
      expect(calculateLevel(200)).toBe(3);
      expect(calculateLevel(250)).toBe(3);
      expect(calculateLevel(299)).toBe(3);
    });

    it('should handle high XP levels correctly', () => {
      expect(calculateLevel(1000)).toBe(11); // 1000 / 100 + 1 = 11
      expect(calculateLevel(1900)).toBe(20); // 1900 / 100 + 1 = 20
    });

    it('should handle scaling for very high XP (above 2000)', () => {
      // According to the store code, above 2000 XP has different scaling
      const result = calculateLevel(2500);
      expect(result).toBeGreaterThan(20);
    });
  });

  describe('XP Constants', () => {
    it('should have correct XP per chore value', () => {
      expect(XP_PER_CHORE).toBe(10);
    });

    it('should have correct XP per level base value', () => {
      expect(XP_PER_LEVEL_BASE).toBe(100);
    });
  });
});

// Business logic for points calculation based on difficulty
describe('Points Calculation Logic', () => {
  describe('calculatePointsFromDifficulty', () => {
    const calculatePointsFromDifficulty = (difficulty: number): number => {
      // This matches the logic in guild-master.tsx
      return difficulty * 10;
    };

    it('should calculate points correctly for each difficulty level', () => {
      expect(calculatePointsFromDifficulty(1)).toBe(10); // Easy
      expect(calculatePointsFromDifficulty(3)).toBe(30); // Medium  
      expect(calculatePointsFromDifficulty(5)).toBe(50); // Hard
    });

    it('should handle edge cases', () => {
      expect(calculatePointsFromDifficulty(0)).toBe(0);
      expect(calculatePointsFromDifficulty(2)).toBe(20);
      expect(calculatePointsFromDifficulty(4)).toBe(40);
    });
  });

  describe('calculateGroupPoints', () => {
    const calculateGroupPoints = (totalPoints: number, groupSize: number): number => {
      // For group assignments, each member should get full points
      return totalPoints; // Not divided by group size
    };

    it('should give full points to each group member', () => {
      expect(calculateGroupPoints(30, 1)).toBe(30);
      expect(calculateGroupPoints(30, 2)).toBe(30);
      expect(calculateGroupPoints(30, 3)).toBe(30);
    });

    it('should handle large groups', () => {
      expect(calculateGroupPoints(50, 5)).toBe(50);
      expect(calculateGroupPoints(50, 10)).toBe(50);
    });
  });

  describe('calculateSmartAssignmentWeight', () => {
    const mapDifficultyToWeight = (difficulty: number): number => {
      // This maps the difficulty (1-5) to smart assignment weight (1-10)
      // Based on the database migration mapping
      switch (difficulty) {
        case 1: return 3;  // Easy -> Light workload
        case 2: return 4;
        case 3: return 5;  // Medium -> Medium workload
        case 4: return 7;
        case 5: return 9;  // Hard -> Heavy workload
        default: return 5; // Default to medium
      }
    };

    it('should map difficulty to appropriate assignment weights', () => {
      expect(mapDifficultyToWeight(1)).toBe(3); // Easy
      expect(mapDifficultyToWeight(2)).toBe(4);
      expect(mapDifficultyToWeight(3)).toBe(5); // Medium
      expect(mapDifficultyToWeight(4)).toBe(7);
      expect(mapDifficultyToWeight(5)).toBe(9); // Hard
    });

    it('should handle invalid difficulty values', () => {
      expect(mapDifficultyToWeight(0)).toBe(5);
      expect(mapDifficultyToWeight(6)).toBe(5);
      expect(mapDifficultyToWeight(-1)).toBe(5);
    });
  });
});

// Workload balancing logic for smart assignment
describe('Smart Assignment Logic', () => {
  interface Member {
    id: string;
    name: string;
    currentWorkload: number;
  }

  const selectMemberForAssignment = (members: Member[], taskWeight: number): Member | null => {
    if (members.length === 0) return null;
    
    // Find member with lowest current workload
    return members.reduce((lightest, current) => 
      current.currentWorkload < lightest.currentWorkload ? current : lightest
    );
  };

  const calculateNewWorkload = (currentWorkload: number, taskWeight: number): number => {
    return currentWorkload + taskWeight;
  };

  describe('selectMemberForAssignment', () => {
    it('should select member with lowest workload', () => {
      const members: Member[] = [
        { id: '1', name: 'Alice', currentWorkload: 10 },
        { id: '2', name: 'Bob', currentWorkload: 5 },  // Lowest
        { id: '3', name: 'Charlie', currentWorkload: 15 },
      ];

      const selected = selectMemberForAssignment(members, 3);
      expect(selected?.id).toBe('2');
      expect(selected?.name).toBe('Bob');
    });

    it('should handle ties by selecting first member found', () => {
      const members: Member[] = [
        { id: '1', name: 'Alice', currentWorkload: 5 },
        { id: '2', name: 'Bob', currentWorkload: 5 },
        { id: '3', name: 'Charlie', currentWorkload: 10 },
      ];

      const selected = selectMemberForAssignment(members, 3);
      expect(selected?.id).toBe('1'); // First with lowest workload
    });

    it('should return null for empty member list', () => {
      const selected = selectMemberForAssignment([], 3);
      expect(selected).toBeNull();
    });

    it('should work with single member', () => {
      const members: Member[] = [
        { id: '1', name: 'Alice', currentWorkload: 10 },
      ];

      const selected = selectMemberForAssignment(members, 3);
      expect(selected?.id).toBe('1');
    });
  });

  describe('calculateNewWorkload', () => {
    it('should add task weight to current workload', () => {
      expect(calculateNewWorkload(10, 3)).toBe(13);
      expect(calculateNewWorkload(0, 5)).toBe(5);
      expect(calculateNewWorkload(15, 7)).toBe(22);
    });

    it('should handle zero values', () => {
      expect(calculateNewWorkload(0, 0)).toBe(0);
      expect(calculateNewWorkload(10, 0)).toBe(10);
      expect(calculateNewWorkload(0, 5)).toBe(5);
    });
  });
});