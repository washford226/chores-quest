import { calculateSmartAssignment, ChoreTemplate, generateCurrentWeekInstances, getNextMonday } from '../lib/utils/choreUtils';

describe('Chore Creation Utils', () => {
  
  describe('getNextMonday', () => {
    it('should return next Monday when current day is Tuesday', () => {
      const tuesday = new Date('2025-09-02T10:00:00.000Z'); // Tuesday, September 2, 2025
      const nextMonday = getNextMonday(tuesday);
      expect(nextMonday.getDay()).toBe(1); // Monday
      expect(nextMonday.toDateString()).toBe('Mon Sep 08 2025');
    });

    it('should return next Monday when current day is Monday', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      const nextMonday = getNextMonday(monday);
      expect(nextMonday.getDay()).toBe(1); // Monday
      expect(nextMonday.toDateString()).toBe('Mon Sep 08 2025'); // Next Monday
    });

    it('should return next Monday when current day is Sunday', () => {
      const sunday = new Date('2025-08-31T10:00:00.000Z'); // Sunday, August 31, 2025
      const nextMonday = getNextMonday(sunday);
      expect(nextMonday.getDay()).toBe(1); // Monday
      expect(nextMonday.toDateString()).toBe('Mon Sep 01 2025');
    });

    it('should set time to start of day', () => {
      const tuesday = new Date('2025-09-02T15:30:45.123Z');
      const nextMonday = getNextMonday(tuesday);
      expect(nextMonday.getHours()).toBe(0);
      expect(nextMonday.getMinutes()).toBe(0);
      expect(nextMonday.getSeconds()).toBe(0);
      expect(nextMonday.getMilliseconds()).toBe(0);
    });
  });

  describe('calculateSmartAssignment', () => {
    it('should return null when no members provided', () => {
      const result = calculateSmartAssignment([], 5, {});
      expect(result).toBeNull();
    });

    it('should return single member when only one available', () => {
      const result = calculateSmartAssignment(['member-1'], 5, {});
      expect(result).toBe('member-1');
    });

    it('should pick member with lowest effective workload', () => {
      const memberWorkloads = {
        'member-1': 10,
        'member-2': 5,
        'member-3': 8
      };
      
      const result = calculateSmartAssignment(['member-1', 'member-2', 'member-3'], 3, memberWorkloads);
      expect(result).toBe('member-2'); // 5 + 3 = 8 (lowest effective workload)
    });

    it('should handle members with no existing workload', () => {
      const memberWorkloads = {
        'member-1': 10
        // member-2 not in workloads, should default to 0
      };
      
      const result = calculateSmartAssignment(['member-1', 'member-2'], 5, memberWorkloads);
      expect(result).toBe('member-2'); // 0 + 5 = 5 < 10 + 5 = 15
    });

    it('should consider chore weight in assignment calculation', () => {
      const memberWorkloads = {
        'member-1': 8,
        'member-2': 10
      };
      
      // With light chore (weight 1), member-1 should be chosen: 8+1=9 < 10+1=11
      let result = calculateSmartAssignment(['member-1', 'member-2'], 1, memberWorkloads);
      expect(result).toBe('member-1');
      
      // With heavy chore (weight 5), member-1 still chosen: 8+5=13 < 10+5=15
      result = calculateSmartAssignment(['member-1', 'member-2'], 5, memberWorkloads);
      expect(result).toBe('member-1');
    });
  });

  describe('generateCurrentWeekInstances - Assignment Strategies', () => {
    const mockChore: ChoreTemplate = {
      id: 'chore-123',
      household_id: 'household-456',
      chore_type: 'daily',
      daily_custom_days: true,
      daily_days: [1], // Monday only
      title: 'Test Assignment Chore'
    };

    describe('Single Assignment Strategy', () => {
      it('should assign to first member when strategy is single', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'single',
          ['member-1', 'member-2', 'member-3'],
          monday
        );

        expect(instances).toHaveLength(1);
        expect(instances[0].assigned_to).toBe('member-1'); // First member
        expect(instances[0].chore_id).toBe('chore-123');
        expect(instances[0].household_id).toBe('household-456');
        expect(instances[0].status).toBe('pending');
      });

      it('should not create instances when no members selected for single strategy', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'single',
          [], // No members
          monday
        );

        expect(instances).toHaveLength(0);
      });
    });

    describe('All Assignment Strategy', () => {
      it('should create separate instances for all members when strategy is all', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'all',
          ['member-1', 'member-2', 'member-3'],
          monday
        );

        expect(instances).toHaveLength(3); // One for each member
        expect(instances[0].assigned_to).toBe('member-1');
        expect(instances[1].assigned_to).toBe('member-2');
        expect(instances[2].assigned_to).toBe('member-3');
        
        // All should have same due date
        const dueDates = instances.map(i => i.due_date);
        expect(dueDates[0]).toBe(dueDates[1]);
        expect(dueDates[1]).toBe(dueDates[2]);
        
        // All should have same chore details
        instances.forEach(instance => {
          expect(instance.chore_id).toBe('chore-123');
          expect(instance.household_id).toBe('household-456');
          expect(instance.status).toBe('pending');
        });
      });

      it('should not create instances when no members selected for all strategy', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'all',
          [], // No members
          monday
        );

        expect(instances).toHaveLength(0);
      });
    });

    describe('Smart Assignment Strategy', () => {
      it('should assign to member with lowest workload when no workloads provided', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'smart',
          ['member-1', 'member-2'],
          monday
        );

        expect(instances).toHaveLength(1);
        expect(instances[0].assigned_to).toBe('member-1'); // Falls back to first member when no workload data
      });

      it('should assign to member with lowest effective workload', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        const memberWorkloads = {
          'member-1': 10, // Higher workload
          'member-2': 5   // Lower workload
        };
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'smart',
          ['member-1', 'member-2'],
          monday,
          memberWorkloads
        );

        expect(instances).toHaveLength(1);
        expect(instances[0].assigned_to).toBe('member-2'); // Should pick member with lower workload
      });

      it('should consider chore weight in smart assignment', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        const memberWorkloads = {
          'member-1': 8,
          'member-2': 10
        };
        
        const choreWithWeight = {
          ...mockChore,
          smart_assignment_weight: 1 // Very light chore
        };
        
        const instances = generateCurrentWeekInstances(
          choreWithWeight,
          'smart',
          ['member-1', 'member-2'],
          monday,
          memberWorkloads
        );

        expect(instances).toHaveLength(1);
        expect(instances[0].assigned_to).toBe('member-1'); // Should pick member-1 (8+1=9 < 10+1=11)
      });

      it('should handle single member for smart strategy', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'smart',
          ['member-1'],
          monday
        );

        expect(instances).toHaveLength(1);
        expect(instances[0].assigned_to).toBe('member-1');
      });
    });

    describe('Group Assignment Strategy', () => {
      it('should assign to first member for group strategy', () => {
        const monday = new Date('2025-09-01T10:00:00.000Z');
        
        const instances = generateCurrentWeekInstances(
          mockChore,
          'group',
          ['member-1', 'member-2'],
          monday
        );

        expect(instances).toHaveLength(1);
        expect(instances[0].assigned_to).toBe('member-1'); // Group strategy assigns to first member
      });
    });
  });

  describe('generateCurrentWeekInstances - Daily Chores', () => {
    const mockChore: ChoreTemplate = {
      id: 'chore-123',
      household_id: 'household-456',
      chore_type: 'daily',
      daily_custom_days: true,
      daily_days: [0, 1, 2, 3, 4, 5, 6], // All 7 days of the week
      title: 'Test Daily Chore'
    };

    it('should create instances from Monday through Saturday when created on Monday', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        monday
      );

      expect(instances).toHaveLength(6); // Mon-Sat (no Sunday, Edge Function handles it)
      
      // Check dates - should be Monday through Saturday (no Sunday since Edge Function handles it)
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([1, 2, 3, 4, 5, 6]); // Mon-Sat
      
      // All should be assigned to member-1 (only member available)
      instances.forEach(instance => {
        expect(instance.assigned_to).toBe('member-1');
        expect(instance.status).toBe('pending');
      });
    });

    it('should create instances from Wednesday through Saturday when created on Wednesday', () => {
      const wednesday = new Date('2025-09-03T10:00:00.000Z'); // Wednesday, September 3, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        wednesday
      );

      expect(instances).toHaveLength(4); // Wed-Sat
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([3, 4, 5, 6]); // Wed-Sat
    });

    it('should create instance only for current Sunday when created on Sunday', () => {
      const sunday = new Date('2025-08-31T10:00:00.000Z'); // Sunday, August 31, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        sunday
      );

      expect(instances).toHaveLength(1); // Only Sunday
      expect(new Date(instances[0].due_date).getUTCDay()).toBe(0); // Sunday
    });

    it('should respect custom day selection when daily_custom_days is true', () => {
      const customChore: ChoreTemplate = {
        ...mockChore,
        daily_custom_days: true,
        daily_days: [1, 3, 5] // Monday, Wednesday, Friday only
      };

      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        customChore,
        'smart',
        ['member-1'],
        monday
      );

      expect(instances).toHaveLength(3); // Mon, Wed, Fri
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([1, 3, 5]); // Mon, Wed, Fri
    });

    it('should use default weekdays when daily_custom_days is false', () => {
      const defaultChore: ChoreTemplate = {
        ...mockChore,
        daily_custom_days: false
      };

      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        defaultChore,
        'smart',
        ['member-1'],
        monday
      );

      expect(instances).toHaveLength(6); // Mon-Sat (default all days, no Sunday since Edge Function handles it)
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([1, 2, 3, 4, 5, 6]); // Mon-Sat
    });
  });

  describe('generateCurrentWeekInstances - Weekly Chores', () => {
    const mockWeeklyChore: ChoreTemplate = {
      id: 'weekly-123',
      household_id: 'household-456',
      chore_type: 'weekly',
      title: 'Test Weekly Chore'
    };

    it('should create one instance due on Sunday when created on Monday', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'smart',
        ['member-1'],
        monday
      );

      expect(instances).toHaveLength(1);
      expect(instances[0].assigned_to).toBe('member-1');
      expect(instances[0].status).toBe('pending');
      expect(instances[0].week_identifier).toBeDefined(); // Should have week identifier
      
      // Should be due on Sunday of the same week
      const dueDate = new Date(instances[0].due_date);
      expect(dueDate.getUTCDay()).toBe(0); // Sunday
    });

    it('should create instances for all members when using all strategy', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'all',
        ['member-1', 'member-2', 'member-3'],
        monday
      );

      expect(instances).toHaveLength(3);
      expect(instances[0].assigned_to).toBe('member-1');
      expect(instances[1].assigned_to).toBe('member-2');
      expect(instances[2].assigned_to).toBe('member-3');
      
      // All should have week identifier
      instances.forEach(instance => {
        expect(instance.week_identifier).toBeDefined();
        expect(instance.status).toBe('pending');
      });
    });

    it('should not create instances when no members selected', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'smart',
        [], // No members
        monday
      );

      expect(instances).toHaveLength(0);
    });
  });

  describe('generateCurrentWeekInstances - Once Chores', () => {
    const mockOnceChore: ChoreTemplate = {
      id: 'once-123',
      household_id: 'household-456',
      chore_type: 'once',
      title: 'Test One-Time Chore'
    };

    it('should create one instance due tomorrow when strategy is single', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        mockOnceChore,
        'single',
        ['member-1'],
        monday
      );

      expect(instances).toHaveLength(1);
      expect(instances[0].assigned_to).toBe('member-1');
      expect(instances[0].status).toBe('pending');
      
      // Should be due tomorrow (Tuesday)
      const dueDate = new Date(instances[0].due_date);
      const expectedDate = new Date('2025-09-02T23:59:59.999Z'); // Tuesday end of day
      expect(dueDate.toISOString()).toBe(expectedDate.toISOString());
    });

    it('should create instances for all members when strategy is all', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockOnceChore,
        'all',
        ['member-1', 'member-2'],
        monday
      );

      expect(instances).toHaveLength(2);
      expect(instances[0].assigned_to).toBe('member-1');
      expect(instances[1].assigned_to).toBe('member-2');
      
      // Both should have same due date
      expect(instances[0].due_date).toBe(instances[1].due_date);
    });

    it('should not create instances when no members selected', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockOnceChore,
        'smart',
        [], // No members
        monday
      );

      expect(instances).toHaveLength(0);
    });
  });

  describe('generateCurrentWeekInstances - Edge Cases', () => {
    it('should handle chore with no specified days', () => {
      const emptyDaysChore: ChoreTemplate = {
        id: 'empty-days-123',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [], // No days specified
        title: 'Empty Days Chore'
      };

      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        emptyDaysChore,
        'smart',
        ['member-1'],
        monday
      );

      expect(instances).toHaveLength(0); // No instances should be created
    });

    it('should handle late night creation correctly', () => {
      const mockChore: ChoreTemplate = {
        id: 'late-night-chore',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [3], // Wednesday only
        title: 'Late Night Chore'
      };

      // Create at 11:59 PM on Wednesday to ensure it doesn't skip into next day
      const lateWednesday = new Date('2025-09-03T23:59:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        lateWednesday
      );

      expect(instances).toHaveLength(1); // Should still create Wednesday instance
      expect(new Date(instances[0].due_date).getUTCDay()).toBe(3); // Wednesday
    });

    it('should generate correct dates across week boundaries', () => {
      const mockChore: ChoreTemplate = {
        id: 'boundary-chore',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [6], // Saturday only
        title: 'Weekend Boundary Chore'
      };

      const saturday = new Date('2025-09-06T10:00:00.000Z'); // Saturday, September 6, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        saturday
      );

      expect(instances).toHaveLength(1); // Only Saturday
      expect(new Date(instances[0].due_date).getUTCDay()).toBe(6); // Saturday
      
      // Should not create next Sunday instance (Edge Function handles that)
      const nextSunday = new Date('2025-09-07T00:00:00.000Z');
      const hasNextSunday = instances.some(instance => {
        const dueDate = new Date(instance.due_date);
        const dueDateUTC = dueDate.toISOString().split('T')[0];
        const nextSundayUTC = nextSunday.toISOString().split('T')[0];
        return dueDateUTC === nextSundayUTC;
      });
      expect(hasNextSunday).toBe(false);
    });
  });

  describe('generateCurrentWeekInstances - Data Integrity', () => {
    const mockChore: ChoreTemplate = {
      id: 'data-chore-123',
      household_id: 'household-456',
      chore_type: 'daily',
      daily_custom_days: true,
      daily_days: [1, 2, 3], // Mon, Tue, Wed
      title: 'Data Integrity Test Chore'
    };

    it('should ensure all instances have required fields', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'all',
        ['member-1', 'member-2'],
        monday
      );

      // Should create 6 instances (3 days × 2 members)
      expect(instances).toHaveLength(6);

      instances.forEach(instance => {
        // Check all required fields exist and are valid
        expect(instance.chore_id).toBe('data-chore-123');
        expect(instance.household_id).toBe('household-456');
        expect(instance.assigned_to).toMatch(/^member-[12]$/);
        expect(instance.status).toBe('pending');
        expect(instance.due_date).toBeDefined();
        
        // Validate due_date format
        expect(() => new Date(instance.due_date)).not.toThrow();
        expect(new Date(instance.due_date).getTime()).toBeGreaterThan(0);
      });
    });

    it('should create instances with valid UTC timestamps', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        monday
      );

      instances.forEach(instance => {
        const dueDate = new Date(instance.due_date);
        
        // Should be valid UTC date
        expect(dueDate.getTime()).toBeGreaterThan(0);
        
        // Should be end of day (23:59:59.999)
        expect(dueDate.getUTCHours()).toBe(23);
        expect(dueDate.getUTCMinutes()).toBe(59);
        expect(dueDate.getUTCSeconds()).toBe(59);
        expect(dueDate.getUTCMilliseconds()).toBe(999);
      });
    });

    it('should maintain consistency across multiple calls', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances1 = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        monday
      );
      
      const instances2 = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        monday
      );

      // Should generate identical results
      expect(instances1).toHaveLength(instances2.length);
      
      instances1.forEach((instance1, index) => {
        const instance2 = instances2[index];
        expect(instance1.chore_id).toBe(instance2.chore_id);
        expect(instance1.household_id).toBe(instance2.household_id);
        expect(instance1.assigned_to).toBe(instance2.assigned_to);
        expect(instance1.status).toBe(instance2.status);
        expect(instance1.due_date).toBe(instance2.due_date);
      });
    });

    it('should generate correct number of instances when created on Wednesday (real-world scenario)', () => {
      // Test the exact scenario from the database: created on Wednesday (Oct 1, 2025)
      const wednesday = new Date('2025-10-01T10:00:00.000Z'); // Wednesday, October 1, 2025
      
      const mockChore: ChoreTemplate = {
        id: 'chore-123',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [1, 2, 3, 4, 5, 6], // Monday through Saturday (no Sunday)
        title: 'Test Daily Chore'
      };

      const instances = generateCurrentWeekInstances(
        mockChore,
        'smart',
        ['member-1'],
        wednesday
      );

      // Should create instances for remaining days: Wed(3), Thu(4), Fri(5), Sat(6)
      expect(instances).toHaveLength(4); // Wednesday through Saturday
      
      // Verify the actual days generated
      const days = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(days).toEqual([3, 4, 5, 6]); // Wed, Thu, Fri, Sat
      
      // Verify all instances have required fields
      instances.forEach(instance => {
        expect(instance.chore_id).toBe('chore-123');
        expect(instance.household_id).toBe('household-456');
        expect(instance.assigned_to).toBe('member-1');
        expect(instance.status).toBe('pending');
        // Daily chores should NOT have week_identifier
        expect(instance.week_identifier).toBeUndefined();
      });
      
      // Verify specific dates for October 2025
      const expectedDates = [
        '2025-10-01T23:59:59.999Z', // Wednesday
        '2025-10-02T23:59:59.999Z', // Thursday  
        '2025-10-03T23:59:59.999Z', // Friday
        '2025-10-04T23:59:59.999Z', // Saturday
      ];
      
      const actualDates = instances.map(i => i.due_date).sort();
      expect(actualDates).toEqual(expectedDates);
    });

    it('should verify Saturday instances are generated for various starting days', () => {
      // Test that Saturday is included when starting from different days
      const testCases = [
        { day: 'Monday', date: '2025-09-29T10:00:00.000Z', expectedCount: 6 },
        { day: 'Tuesday', date: '2025-09-30T10:00:00.000Z', expectedCount: 5 },
        { day: 'Wednesday', date: '2025-10-01T10:00:00.000Z', expectedCount: 4 },
        { day: 'Thursday', date: '2025-10-02T10:00:00.000Z', expectedCount: 3 },
        { day: 'Friday', date: '2025-10-03T10:00:00.000Z', expectedCount: 2 },
        { day: 'Saturday', date: '2025-10-04T10:00:00.000Z', expectedCount: 1 },
      ];

      const mockChore: ChoreTemplate = {
        id: 'chore-123',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [1, 2, 3, 4, 5, 6], // Monday through Saturday
        title: 'Test Daily Chore'
      };

      testCases.forEach(({ day, date, expectedCount }) => {
        const instances = generateCurrentWeekInstances(
          mockChore,
          'smart',
          ['member-1'],
          new Date(date)
        );

        expect(instances).toHaveLength(expectedCount);
        
        // Verify Saturday (day 6) is included when it should be
        const days = instances.map(i => new Date(i.due_date).getUTCDay());
        const hasSaturday = days.includes(6);
        
        if (expectedCount >= 1) {
          expect(hasSaturday).toBe(true);
        }
      });
    });
  });
});