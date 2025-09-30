import { ChoreTemplate, generateCurrentWeekInstances, getNextMonday } from '../lib/utils/choreUtils';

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
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(6); // Mon, Tue, Wed, Thu, Fri, Sat
      
      // Check dates - should be Monday through Saturday (no Sunday since Edge Function handles it)
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([1, 2, 3, 4, 5, 6]); // Mon-Sat
      
      // All should be unassigned for auto-weight
      instances.forEach(instance => {
        expect(instance.assigned_to).toBeNull();
        expect(instance.status).toBe('pending');
        expect(instance.chore_id).toBe('chore-123');
        expect(instance.household_id).toBe('household-456');
      });
    });

    it('should create instances from Wednesday through Saturday when created on Wednesday', () => {
      const wednesday = new Date('2025-09-03T10:00:00.000Z'); // Wednesday, September 3, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'auto-weight',
        [],
        wednesday
      );

      expect(instances).toHaveLength(4); // Wed, Thu, Fri, Sat
      
      // Check dates - should be Wednesday through Saturday
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([3, 4, 5, 6]); // Wed-Sat
    });

    it('should create instances from Friday through Saturday when created on Friday', () => {
      const friday = new Date('2025-09-05T10:00:00.000Z'); // Friday, September 5, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'auto-weight',
        [],
        friday
      );

      expect(instances).toHaveLength(2); // Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([5, 6]); // Fri-Sat
    });

    it('should create instance only for Saturday when created on Saturday', () => {
      const saturday = new Date('2025-09-06T10:00:00.000Z'); // Saturday, September 6, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'auto-weight',
        [],
        saturday
      );

      expect(instances).toHaveLength(1); // Only Saturday
      expect(new Date(instances[0].due_date).getUTCDay()).toBe(6); // Saturday
    });

    it('should create instance only for current Sunday when created on Sunday', () => {
      const sunday = new Date('2025-08-31T10:00:00.000Z'); // Sunday, August 31, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'auto-weight',
        [],
        sunday
      );

      expect(instances).toHaveLength(1); // Only current Sunday
      expect(new Date(instances[0].due_date).getUTCDay()).toBe(0); // Sunday
    });

    it('should respect custom day selection when daily_custom_days is true', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      const weekdaysOnlyChore = {
        ...mockChore,
        daily_days: [1, 2, 3, 4, 5] // Monday to Friday only
      };
      
      const instances = generateCurrentWeekInstances(
        weekdaysOnlyChore,
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(5); // Mon, Tue, Wed, Thu, Fri (no Sat for weekdays-only)
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([1, 2, 3, 4, 5]); // Mon-Fri only
    });

    it('should use default weekdays when daily_custom_days is false', () => {
      const tuesday = new Date('2025-09-02T10:00:00.000Z');
      const defaultChore = {
        ...mockChore,
        daily_custom_days: false,
        daily_days: undefined
      };
      
      const instances = generateCurrentWeekInstances(
        defaultChore,
        'auto-weight',
        [],
        tuesday
      );

      expect(instances).toHaveLength(4); // Tue, Wed, Thu, Fri (default Mon-Fri, starting from Tue)
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([2, 3, 4, 5]); // Tue-Fri
    });

    it('should create instances from current day through Saturday when created late at night', () => {
      // Test creating a chore at 11:59 PM on Wednesday to ensure it doesn't skip into next day
      const lateWednesday = new Date('2025-09-03T23:59:00.000Z'); // Wednesday night, September 3, 2025
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'auto-weight',
        [],
        lateWednesday
      );

      expect(instances).toHaveLength(4); // Wed, Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getUTCDay()).sort();
      expect(dates).toEqual([3, 4, 5, 6]); // Wednesday through Saturday
      
      // Verify we didn't accidentally skip Wednesday due to late hour
      const wednesdayInstance = instances.find(i => new Date(i.due_date).getUTCDay() === 3);
      expect(wednesdayInstance).toBeDefined();
    });
  });

  describe('Current Week Generation - Comprehensive Day Coverage', () => {
    // Test that verifies generation from current day until Saturday for every possible starting day
    const allDaysChore: ChoreTemplate = {
      id: 'chore-all-days',
      household_id: 'household-456',
      chore_type: 'daily',
      daily_custom_days: true,
      daily_days: [0, 1, 2, 3, 4, 5, 6], // All days: Sun, Mon, Tue, Wed, Thu, Fri, Sat
      title: 'All Days Chore'
    };

    it('should generate only Sunday when created on Sunday (Edge Function handles next week)', () => {
      const sunday = new Date('2025-08-31T10:00:00.000Z'); // Sunday, August 31, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        sunday
      );

      // Should only create Sunday instance (today), not the whole week
      // Because Edge Function will handle next week starting Sunday midnight
      expect(instances).toHaveLength(1);
      expect(new Date(instances[0].due_date).getUTCDay()).toBe(0); // Sunday only
    });

    it('should generate Monday through Saturday when created on Monday', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(6); // Mon, Tue, Wed, Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([1, 2, 3, 4, 5, 6]); // Mon-Sat (no Sunday)
    });

    it('should generate Tuesday through Saturday when created on Tuesday', () => {
      const tuesday = new Date('2025-09-02T10:00:00.000Z'); // Tuesday, September 2, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        tuesday
      );

      expect(instances).toHaveLength(5); // Tue, Wed, Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([2, 3, 4, 5, 6]); // Tue-Sat
    });

    it('should generate Wednesday through Saturday when created on Wednesday', () => {
      const wednesday = new Date('2025-09-03T10:00:00.000Z'); // Wednesday, September 3, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        wednesday
      );

      expect(instances).toHaveLength(4); // Wed, Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([3, 4, 5, 6]); // Wed-Sat
    });

    it('should generate Thursday through Saturday when created on Thursday', () => {
      const thursday = new Date('2025-09-04T10:00:00.000Z'); // Thursday, September 4, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        thursday
      );

      expect(instances).toHaveLength(3); // Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([4, 5, 6]); // Thu-Sat
    });

    it('should generate Friday through Saturday when created on Friday', () => {
      const friday = new Date('2025-09-05T10:00:00.000Z'); // Friday, September 5, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        friday
      );

      expect(instances).toHaveLength(2); // Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([5, 6]); // Fri-Sat
    });

    it('should generate only Saturday when created on Saturday', () => {
      const saturday = new Date('2025-09-06T10:00:00.000Z'); // Saturday, September 6, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        saturday
      );

      expect(instances).toHaveLength(1); // Only Sat
      expect(new Date(instances[0].due_date).getDay()).toBe(6); // Saturday
    });

    it('should stop at Saturday and not generate next Sunday', () => {
      // This test ensures we never generate next week's Sunday, which would conflict with Edge Function
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(6); // Monday through Saturday

      // Verify no instance has due date of next Sunday (September 7, 2025)
      const nextSunday = new Date('2025-09-07T00:00:00.000Z'); // Explicitly UTC Sunday
      
      const hasNextSunday = instances.some(instance => {
        const dueDate = new Date(instance.due_date);
        // Compare using UTC date strings to avoid timezone conversion
        const dueDateUTC = dueDate.toISOString().split('T')[0]; // YYYY-MM-DD
        const nextSundayUTC = nextSunday.toISOString().split('T')[0]; // YYYY-MM-DD
        return dueDateUTC === nextSundayUTC;
      });
      
      expect(hasNextSunday).toBe(false);
      
      // Verify all dates are within current week (Sept 1-6, 2025)
      instances.forEach(instance => {
        const dueDate = new Date(instance.due_date);
        expect(dueDate.getDate()).toBeGreaterThanOrEqual(1); // Sept 1 or later
        expect(dueDate.getDate()).toBeLessThanOrEqual(6);   // Sept 6 or earlier
      });
    });

    it('should handle edge case of creating chore on Saturday 11:59 PM', () => {
      const lateSaturday = new Date('2025-09-06T23:59:00.000Z'); // Saturday night
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        lateSaturday
      );

      expect(instances).toHaveLength(1); // Only Saturday
      expect(new Date(instances[0].due_date).getDay()).toBe(6); // Saturday
    });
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

    it('should assign to single member when strategy is single', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'single',
        ['member-1', 'member-2'],
        monday
      );

      expect(instances).toHaveLength(1);
      expect(instances[0].assigned_to).toBe('member-1'); // First member
    });

    it('should create separate instances for all members when strategy is multiple-all', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'multiple-all',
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
    });

    it('should leave unassigned for auto-weight strategy', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'auto-weight',
        ['member-1', 'member-2'],
        monday
      );

      expect(instances).toHaveLength(1);
      expect(instances[0].assigned_to).toBeNull();
    });

    it('should leave unassigned for group strategy', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'group',
        ['member-1', 'member-2'],
        monday
      );

      expect(instances).toHaveLength(1);
      expect(instances[0].assigned_to).toBeNull();
    });
  });

  describe('generateCurrentWeekInstances - Weekly Chores', () => {
    const mockWeeklyChore: ChoreTemplate = {
      id: 'weekly-123',
      household_id: 'household-456',
      chore_type: 'weekly',
      title: 'Test Weekly Chore'
    };

    it('should create one instance due on Friday when created on Monday', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(1);
      expect(new Date(instances[0].due_date).getDay()).toBe(0); // Sunday (end of week)
      expect(instances[0].assigned_to).toBeNull();
    });

    it('should create one instance when created on Friday', () => {
      const friday = new Date('2025-09-05T10:00:00.000Z'); // Friday, September 5, 2025
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'auto-weight',
        [],
        friday
      );

      expect(instances).toHaveLength(1);
      expect(new Date(instances[0].due_date).getDay()).toBe(0); // Sunday (end of week)
    });

    it('should create instances when created on Saturday', () => {
      const saturday = new Date('2025-09-06T10:00:00.000Z'); // Saturday, September 6, 2025
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'auto-weight',
        [],
        saturday
      );

      expect(instances).toHaveLength(1); // Always create instance for current week
      expect(new Date(instances[0].due_date).getDay()).toBe(0); // Due on Sunday (end of week)
    });

    it('should create instances when created on Sunday (current week)', () => {
      // When created on Sunday, should still create instance for current week ending that day
      const sunday = new Date('2025-09-07T10:00:00.000Z'); // Sunday, September 7, 2025
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'auto-weight',
        [],
        sunday
      );

      expect(instances).toHaveLength(1); // Create instance for current week
      expect(new Date(instances[0].due_date).getDay()).toBe(0); // Due on Sunday (end of week)
    });

    it('should create instances when created on Thursday', () => {
      const thursday = new Date('2025-09-04T10:00:00.000Z'); // Thursday, September 4, 2025 (today)
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'auto-weight',
        [],
        thursday
      );

      expect(instances).toHaveLength(1); // Create instance for current week
      expect(new Date(instances[0].due_date).getDay()).toBe(0); // Due on Sunday (end of week)
      expect(instances[0].assigned_to).toBeNull(); // Auto-weight strategy leaves unassigned
    });

    it('should create instances with single assignment strategy', () => {
      const thursday = new Date('2025-09-04T10:00:00.000Z'); // Thursday, September 4, 2025
      const selectedMembers = ['member-123'];
      
      const instances = generateCurrentWeekInstances(
        mockWeeklyChore,
        'single',
        selectedMembers,
        thursday
      );

      expect(instances).toHaveLength(1); // Create instance for current week
      expect(new Date(instances[0].due_date).getDay()).toBe(0); // Due on Sunday (end of week)
      expect(instances[0].assigned_to).toBe('member-123'); // Single strategy assigns to selected member
    });
  });

  describe('generateCurrentWeekInstances - Once Chores', () => {
    const mockOnceChore: ChoreTemplate = {
      id: 'once-123',
      household_id: 'household-456',
      chore_type: 'once',
      title: 'Test Once Chore'
    };

    it('should create one instance due tomorrow', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        mockOnceChore,
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(1);
      
      const dueDate = new Date(instances[0].due_date);
      const expectedDate = new Date('2025-09-02T23:59:59.999Z'); // Tuesday end of day
      
      expect(dueDate.toDateString()).toBe(expectedDate.toDateString());
      expect(dueDate.getUTCHours()).toBe(23); // Check UTC hours since we create dates in UTC
      expect(dueDate.getUTCMinutes()).toBe(59);
    });

    it('should assign to all members when strategy is multiple-all', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockOnceChore,
        'multiple-all',
        ['member-1', 'member-2'],
        monday
      );

      expect(instances).toHaveLength(2);
      expect(instances[0].assigned_to).toBe('member-1');
      expect(instances[1].assigned_to).toBe('member-2');
    });

    it('should create instance due on Sunday when created on Saturday', () => {
      const saturday = new Date('2025-09-06T10:00:00.000Z'); // Saturday, September 6, 2025
      
      const instances = generateCurrentWeekInstances(
        mockOnceChore,
        'auto-weight',
        [],
        saturday
      );

      expect(instances).toHaveLength(1);
      
      const dueDate = new Date(instances[0].due_date);
      expect(dueDate.getDay()).toBe(0); // Should be Sunday
      expect(dueDate.getDate()).toBe(7); // September 7th
      expect(dueDate.getMonth()).toBe(8); // September (0-indexed)
      
      // Verify it's end of day Sunday but doesn't push into next week
      expect(dueDate.getUTCHours()).toBe(23);
      expect(dueDate.getUTCMinutes()).toBe(59);
      expect(instances[0].assigned_to).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty selectedMembers array', () => {
      const mockChore: ChoreTemplate = {
        id: 'chore-123',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [1],
        title: 'Test Chore'
      };
      
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'single',
        [], // Empty array
        monday
      );

      expect(instances).toHaveLength(1);
      expect(instances[0].assigned_to).toBeNull(); // Should fallback to null
    });

    it('should handle single strategy with no members (explicit null assignment)', () => {
      const mockChore: ChoreTemplate = {
        id: 'chore-123',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [1], // Monday only
        title: 'Test Chore'
      };
      
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'single', // Single strategy but no members provided
        [], // Explicitly empty array
        monday
      );

      expect(instances).toHaveLength(1);
      expect(instances[0].assigned_to).toBeNull(); // Should explicitly be null when no members
      expect(instances[0].status).toBe('pending');
    });

    it('should handle chore with no selected days', () => {
      const mockChore: ChoreTemplate = {
        id: 'chore-123',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [], // No days selected
        title: 'Test Chore'
      };
      
      const monday = new Date('2025-09-01T10:00:00.000Z');
      
      const instances = generateCurrentWeekInstances(
        mockChore,
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(0); // No instances should be created
    });
  });

  // Test comprehensive coverage for current date until Saturday behavior
  describe('Current Week Generation - Comprehensive Day Coverage', () => {
    // Test that verifies generation from current day until Saturday for every possible starting day
    const allDaysChore: ChoreTemplate = {
      id: 'chore-all-days',
      household_id: 'household-456',
      chore_type: 'daily',
      daily_custom_days: true,
      daily_days: [0, 1, 2, 3, 4, 5, 6], // All days: Sun, Mon, Tue, Wed, Thu, Fri, Sat
      title: 'All Days Chore'
    };

    it('should generate Sunday only when created on Sunday (Edge Function handles next week)', () => {
      const sunday = new Date('2025-08-31T10:00:00.000Z'); // Sunday, August 31, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        sunday
      );

      // Should only create Sunday instance (today), not the whole week
      // Because Edge Function will handle next week starting Sunday midnight
      expect(instances).toHaveLength(1);
      expect(new Date(instances[0].due_date).getDay()).toBe(0); // Sunday only
    });

    it('should generate Monday through Saturday when created on Monday', () => {
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        monday
      );

      expect(instances).toHaveLength(6); // Mon, Tue, Wed, Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([1, 2, 3, 4, 5, 6]); // Mon-Sat (no Sunday)
    });

    it('should generate Tuesday through Saturday when created on Tuesday', () => {
      const tuesday = new Date('2025-09-02T10:00:00.000Z'); // Tuesday, September 2, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        tuesday
      );

      expect(instances).toHaveLength(5); // Tue, Wed, Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([2, 3, 4, 5, 6]); // Tue-Sat
    });

    it('should generate Wednesday through Saturday when created on Wednesday', () => {
      const wednesday = new Date('2025-09-03T10:00:00.000Z'); // Wednesday, September 3, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        wednesday
      );

      expect(instances).toHaveLength(4); // Wed, Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([3, 4, 5, 6]); // Wed-Sat
    });

    it('should generate Thursday through Saturday when created on Thursday', () => {
      const thursday = new Date('2025-09-04T10:00:00.000Z'); // Thursday, September 4, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        thursday
      );

      expect(instances).toHaveLength(3); // Thu, Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([4, 5, 6]); // Thu-Sat
    });

    it('should generate Friday through Saturday when created on Friday', () => {
      const friday = new Date('2025-09-05T10:00:00.000Z'); // Friday, September 5, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        friday
      );

      expect(instances).toHaveLength(2); // Fri, Sat
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([5, 6]); // Fri-Sat
    });

    it('should generate only Saturday when created on Saturday', () => {
      const saturday = new Date('2025-09-06T10:00:00.000Z'); // Saturday, September 6, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        saturday
      );

      expect(instances).toHaveLength(1); // Only Sat
      expect(new Date(instances[0].due_date).getDay()).toBe(6); // Saturday
    });

    it('should stop at Saturday and never generate next Sunday', () => {
      // This test ensures we never generate next week's Sunday, which would conflict with Edge Function
      const monday = new Date('2025-09-01T10:00:00.000Z'); // Monday, September 1, 2025
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        monday
      );

      // Verify no instance has due date of next Sunday (September 7, 2025)
      const nextSunday = new Date('2025-09-07T00:00:00.000Z');
      const hasNextSunday = instances.some(instance => {
        const dueDate = new Date(instance.due_date);
        // Compare using UTC date strings to avoid timezone conversion
        const dueDateUTC = dueDate.toISOString().split('T')[0]; // YYYY-MM-DD
        const nextSundayUTC = nextSunday.toISOString().split('T')[0]; // YYYY-MM-DD
        return dueDateUTC === nextSundayUTC;
      });
      
      expect(hasNextSunday).toBe(false);
      
      // Verify all dates are within current week (Sept 1-6, 2025)
      instances.forEach(instance => {
        const dueDate = new Date(instance.due_date);
        expect(dueDate.getDate()).toBeGreaterThanOrEqual(1); // Sept 1 or later
        expect(dueDate.getDate()).toBeLessThanOrEqual(6);   // Sept 6 or earlier
      });
    });

    it('should handle edge case of creating chore on Saturday 11:59 PM', () => {
      const lateSaturday = new Date('2025-09-06T23:59:00.000Z'); // Saturday night
      
      const instances = generateCurrentWeekInstances(
        allDaysChore,
        'auto-weight',
        [],
        lateSaturday
      );

      expect(instances).toHaveLength(1); // Only Saturday
      expect(new Date(instances[0].due_date).getDay()).toBe(6); // Saturday
    });

    it('should verify current-date-to-Saturday logic for weekday chores', () => {
      // Test weekday-only chore created on Tuesday
      const weekdayChore: ChoreTemplate = {
        id: 'weekday-chore',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [1, 2, 3, 4, 5], // Monday to Friday only
        title: 'Weekday Chore'
      };

      const tuesday = new Date('2025-09-02T10:00:00.000Z'); // Tuesday, September 2, 2025
      
      const instances = generateCurrentWeekInstances(
        weekdayChore,
        'auto-weight',
        [],
        tuesday
      );

      expect(instances).toHaveLength(4); // Tue, Wed, Thu, Fri (no Saturday for weekday chore)
      const dates = instances.map(i => new Date(i.due_date).getDay()).sort();
      expect(dates).toEqual([2, 3, 4, 5]); // Tue-Fri
    });

    it('should verify weekend chore created on Saturday only generates Saturday', () => {
      const weekendChore: ChoreTemplate = {
        id: 'weekend-chore',
        household_id: 'household-456',
        chore_type: 'daily',
        daily_custom_days: true,
        daily_days: [0, 6], // Sunday and Saturday only
        title: 'Weekend Chore'
      };

      const saturday = new Date('2025-09-06T10:00:00.000Z'); // Saturday, September 6, 2025
      
      const instances = generateCurrentWeekInstances(
        weekendChore,
        'auto-weight',
        [],
        saturday
      );

      expect(instances).toHaveLength(1); // Only Saturday
      expect(new Date(instances[0].due_date).getDay()).toBe(6); // Saturday
      
      // Should not create next Sunday instance
      const nextSunday = new Date('2025-09-07T00:00:00.000Z');
      const hasNextSunday = instances.some(instance => {
        const dueDate = new Date(instance.due_date);
        // Compare using UTC date strings to avoid timezone conversion
        const dueDateUTC = dueDate.toISOString().split('T')[0]; // YYYY-MM-DD
        const nextSundayUTC = nextSunday.toISOString().split('T')[0]; // YYYY-MM-DD
        return dueDateUTC === nextSundayUTC;
      });
      expect(hasNextSunday).toBe(false);
    });
  });