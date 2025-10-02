import { describe, expect, it } from '@jest/globals';

/**
 * Test suite for chore display logic to debug why personal chores aren't showing
 */
describe('Chore Display Logic', () => {
  describe('Date comparison logic', () => {
    it('should correctly identify today chores with timestamp', () => {
      // Test with current date to see the actual timezone behavior
      const now = new Date();
      const choreInstance = {
        due_date: now.toISOString(), // Current time as ISO string
        chores: {
          chore_type: 'daily',
          assignment_strategy: 'smart'
        }
      };
      
      // This is how index.tsx is now comparing dates (YYYY-MM-DD format)
      const dueDate = new Date(choreInstance.due_date);
      const instanceDateString = dueDate.getFullYear() + '-' + 
        String(dueDate.getMonth() + 1).padStart(2, '0') + '-' + 
        String(dueDate.getDate()).padStart(2, '0');
      
      const todayString = now.getFullYear() + '-' + 
        String(now.getMonth() + 1).padStart(2, '0') + '-' + 
        String(now.getDate()).padStart(2, '0');
      
      // They should be equal when using the same local date reference
      expect(instanceDateString).toBe(todayString);
    });

    it('should correctly filter chores by assignment strategy', () => {
      const now = new Date();
      const todayISO = now.toISOString();
      
      const mockChoreInstances = [
        {
          id: '1',
          due_date: todayISO,
          chores: {
            chore_type: 'daily',
            assignment_strategy: 'smart',
            title: 'Personal Chore'
          },
          status: 'pending'
        },
        {
          id: '2', 
          due_date: todayISO,
          chores: {
            chore_type: 'daily',
            assignment_strategy: 'group',
            title: 'Group Chore'
          },
          status: 'pending'
        },
        {
          id: '3',
          due_date: todayISO, 
          chores: {
            chore_type: 'weekly',
            assignment_strategy: 'smart',
            title: 'Weekly Chore'
          },
          status: 'pending'
        }
      ];

      // Simulate the processing logic from index.tsx using YYYY-MM-DD format
      const todayString = now.getFullYear() + '-' + 
        String(now.getMonth() + 1).padStart(2, '0') + '-' + 
        String(now.getDate()).padStart(2, '0');
      
      const personal: any[] = [];
      const group: any[] = [];
      const weekly: any[] = [];

      mockChoreInstances.forEach((instance: any) => {
        const dueDate = new Date(instance.due_date);
        const instanceDateString = dueDate.getFullYear() + '-' + 
          String(dueDate.getMonth() + 1).padStart(2, '0') + '-' + 
          String(dueDate.getDate()).padStart(2, '0');
        
        const choreType = instance.chores?.chore_type || 'daily';
        const assignmentStrategy = instance.chores?.assignment_strategy || 'single';
        
        const chore = {
          id: instance.id,
          name: instance.chores?.title || 'Untitled Chore',
          completed: instance.status === 'completed',
          type: choreType === 'weekly' ? 'weekly' : (assignmentStrategy === 'group' ? 'group' : 'personal'),
        };

        // This is the logic from index.tsx
        if (choreType !== 'weekly') {
          const isToday = instanceDateString === todayString;
          
          if (isToday) {
            if (assignmentStrategy === 'group') {
              group.push(chore);
            } else {
              personal.push(chore);
            }
          }
        }
      });

      expect(personal).toHaveLength(1);
      expect(personal[0].name).toBe('Personal Chore');
      expect(group).toHaveLength(1);
      expect(group[0].name).toBe('Group Chore');
      expect(weekly).toHaveLength(0); // Weekly chores are handled separately
    });

    it('should match useMyChoreInstances query logic', () => {
      // Test the query logic using current date
      const today = new Date();
      const todayDateString = today.toISOString().split('T')[0]; // "YYYY-MM-DD" format
      
      // Sample chore data like from your database
      const choreInstances = [
        {
          due_date: today.toISOString(), // Today
          status: 'pending'
        },
        {
          due_date: new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString(), // Yesterday
          status: 'pending' 
        },
        {
          due_date: new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
          status: 'pending'
        }
      ];

      // This simulates the gte filter in useMyChoreInstances
      const filteredChores = choreInstances.filter(chore => 
        chore.due_date >= todayDateString
      );

      // Today and tomorrow should be included (yesterday should be filtered out)
      expect(filteredChores).toHaveLength(2);
    });
  });
});