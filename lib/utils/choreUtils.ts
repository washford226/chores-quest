/**
 * Chore creation utilities for generating quest instances
 */

// Helper function to get current week identifier in ISO format (YYYY-WNN)
function getCurrentWeekIdentifier(date: Date = new Date()): string {
  const target = new Date(date.valueOf());
  const dayNumber = (date.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNumber + 3);
  const firstThursday = target.getTime();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
  }
  const weekNumber = 1 + Math.ceil((firstThursday - target.getTime()) / 604800000);
  const year = date.getFullYear();
  const weekId = `${year}-W${weekNumber.toString().padStart(2, '0')}`;
  
  return weekId;
}

export interface ChoreInstance {
  chore_id: string;
  household_id: string;
  due_date: string;
  assigned_to: string; // Required - must have someone assigned
  status: 'pending' | 'completed' | 'overdue' | 'skipped';
  week_identifier?: string; // Only for weekly chores, ISO week format (YYYY-WNN)
}

export interface ChoreTemplate {
  id: string;
  household_id: string;
  chore_type: 'once' | 'daily' | 'weekly' | 'monthly';
  daily_custom_days?: boolean;
  daily_days?: number[];
  weekly_frequency?: string;
  title: string;
  smart_assignment_weight?: number; // Algorithm weight for smart assignment (1-10): Lower = lighter workload impact
}

/**
 * Interface for member workload data
 */
export interface MemberWorkload {
  memberId: string;
  currentWorkload: number; // Sum of difficulty scores from active chores
}

/**
 * Calculates the best member to assign a chore to based on smart assignment algorithm
 * @param selectedMembers - Array of member IDs available for assignment
 * @param choreWeight - The smart assignment weight of the chore (1-10, lower = lighter impact)
 * @param memberWorkloads - Current workload data for each member
 * @returns The member ID that should be assigned the chore
 */
export function calculateSmartAssignment(
  selectedMembers: string[],
  choreWeight: number = 5, // Default to medium weight if not provided
  memberWorkloads: { [memberId: string]: number } = {}
): string | null {
  if (selectedMembers.length === 0) {
    return null;
  }

  if (selectedMembers.length === 1) {
    return selectedMembers[0];
  }

  // Calculate effective workload after adding this chore for each member
  let bestMember = selectedMembers[0];
  let lowestEffectiveWorkload = Number.MAX_SAFE_INTEGER;

  for (const memberId of selectedMembers) {
    const currentWorkload = memberWorkloads[memberId] || 0;
    // Effective workload is current workload + chore weight
    // Lower chore weights have less impact on workload
    const effectiveWorkload = currentWorkload + choreWeight;

    if (effectiveWorkload < lowestEffectiveWorkload) {
      lowestEffectiveWorkload = effectiveWorkload;
      bestMember = memberId;
    }
  }

  return bestMember;
}

/**
 * Generates quest instances for the current week based on a chore template
 * @param chore - The chore template
 * @param assignmentType - How to assign the chores ('single', 'multiple-all', 'auto-weight', 'group')
 * @param selectedMembers - Array of member IDs for assignment
 * @param currentDate - Current date (for testing purposes)
 * @param memberWorkloads - Current workload data for smart assignment (optional)
 * @returns Array of chore instances to create
 */
export function generateCurrentWeekInstances(
  chore: ChoreTemplate,
  assignmentType: string,
  selectedMembers: string[],
  currentDate: Date = new Date(),
  memberWorkloads: { [memberId: string]: number } = {}
): ChoreInstance[] {
  const today = new Date(currentDate);
  const currentDayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
  
  // Get the start of current week (Monday)
  const weekStart = new Date(today);
  const daysFromMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek; // Handle Sunday
  weekStart.setDate(today.getDate() + daysFromMonday);
  weekStart.setHours(0, 0, 0, 0);

  const instances: ChoreInstance[] = [];
  
  // Generate instances based on chore type
  if (chore.chore_type === 'daily') {
    // For daily chores, create instances for remaining days this week
    // Use daily_days if custom days is enabled, otherwise default to Sun-Sat
    const daysToGenerate = chore.daily_custom_days 
      ? (chore.daily_days || []) // Use custom days (could be empty)
      : [0,1,2,3,4,5,6]; // Default Sun-Sat (all days)
    
    // Get the week identifier for this week (needed for Guild Master display)
    const weekIdentifier = getCurrentWeekIdentifier(currentDate);
    
    // Special handling for Sunday: only create instance for today, don't create full week
    // This is because Edge Function handles next week starting Sunday midnight
    const todayDay = today.getDay(); // 0=Sunday, 1=Monday, ... 6=Saturday
    
    if (todayDay === 0) {
      // Today is Sunday - only create instance for today if Sunday is in the template
      if (daysToGenerate.includes(0)) {
        // Create target date for today, using UTC to avoid timezone issues
        const targetDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999));
        
        // Determine assignment based on strategy
        if (assignmentType === 'all' && selectedMembers.length > 0) {
          // For 'all' strategy, we'll create separate instances for each member
          selectedMembers.forEach(memberId => {
            instances.push({
              chore_id: chore.id,
              household_id: chore.household_id,
              due_date: targetDate.toISOString(),
              assigned_to: memberId,
              status: 'pending'
            });
          });
        } else if (selectedMembers.length > 0) {
          // For single, smart, or group assignment, create one instance
          let assignedTo = selectedMembers[0]; // Default to first member
          if (assignmentType === 'smart') {
            // For smart assignment, use the smart assignment algorithm
            const choreWeight = chore.smart_assignment_weight || 5; // Default to medium weight
            assignedTo = calculateSmartAssignment(selectedMembers, choreWeight, memberWorkloads) || selectedMembers[0];
          }
          
          instances.push({
            chore_id: chore.id,
            household_id: chore.household_id,
            due_date: targetDate.toISOString(),
            assigned_to: assignedTo,
            status: 'pending'
          });
        }
      }
    } else {
      // For other days, calculate how many days until Saturday (the last day we generate for)
      const daysUntilSaturday = 6 - todayDay; // Days from today to Saturday
      
      // Generate instances from today through Saturday only
      for (let i = 0; i <= daysUntilSaturday; i++) {
        // Create target date by adding days to today's date, using UTC to avoid timezone issues
        const targetDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + i, 23, 59, 59, 999));
        
        const jsDay = targetDate.getUTCDay(); // Use UTC day to match UTC date creation
        
        // Only create instances for days that are specified in the chore template
        if (daysToGenerate.includes(jsDay)) {
          // Determine assignment based on strategy
          if (assignmentType === 'all' && selectedMembers.length > 0) {
            // For 'all' strategy, we'll create separate instances for each member
            selectedMembers.forEach(memberId => {
              instances.push({
                chore_id: chore.id,
                household_id: chore.household_id,
                due_date: targetDate.toISOString(),
                assigned_to: memberId,
                status: 'pending'
              });
            });
            continue; // Skip the single instance creation below
          }
          
          // For single, smart, or group assignment, create one instance
          let assignedTo = selectedMembers[0] || null; // Default to first member
          if (assignmentType === 'smart' && selectedMembers.length > 0) {
            // For smart assignment, use the smart assignment algorithm
            const choreWeight = chore.smart_assignment_weight || 5; // Default to medium weight
            assignedTo = calculateSmartAssignment(selectedMembers, choreWeight, memberWorkloads);
          } else if (assignmentType === 'group' && selectedMembers.length > 0) {
            // For group assignment, assign to first member but allow others to claim it
            assignedTo = selectedMembers[0];
          }
          
          // Only create instance if we have someone to assign it to
          if (assignedTo) {
            instances.push({
              chore_id: chore.id,
              household_id: chore.household_id,
              due_date: targetDate.toISOString(),
              assigned_to: assignedTo,
              status: 'pending'
            });
          }
        }
      }
    }
  } else if (chore.chore_type === 'weekly') {
    // For weekly chores, create one instance for this week (due on Sunday end of week)
    const sunday = new Date(weekStart);
    sunday.setDate(weekStart.getDate() + 6); // Sunday (end of week)
    // Use UTC methods to avoid timezone issues
    const sundayUTC = new Date(Date.UTC(
      sunday.getFullYear(), 
      sunday.getMonth(), 
      sunday.getDate(), 
      23, 59, 59, 999
    ));
    
    // Get the week identifier for this week
    const weekIdentifier = getCurrentWeekIdentifier(currentDate);
    
    // Always create instance for current week regardless of frequency setting
    // The frequency (every/every_other/every_third) will be handled by Edge Function for future weeks
    
    if (assignmentType === 'all' && selectedMembers.length > 0) {
      // Create separate instances for each member
      selectedMembers.forEach(memberId => {
        instances.push({
          chore_id: chore.id,
          household_id: chore.household_id,
          due_date: sundayUTC.toISOString(),
          assigned_to: memberId,
          status: 'pending',
          week_identifier: weekIdentifier
        });
      });
    } else if (selectedMembers.length > 0) {
      // Create single instance (for single, smart, or group strategy)
      let assignedTo = selectedMembers[0]; // Default to first member
      if (assignmentType === 'smart') {
        // For smart assignment, use the smart assignment algorithm
        const choreWeight = chore.smart_assignment_weight || 5; // Default to medium weight
        assignedTo = calculateSmartAssignment(selectedMembers, choreWeight, memberWorkloads) || selectedMembers[0];
      }
      
      instances.push({
        chore_id: chore.id,
        household_id: chore.household_id,
        due_date: sundayUTC.toISOString(),
        assigned_to: assignedTo,
        status: 'pending',
        week_identifier: weekIdentifier
      });
    }
  } else if (chore.chore_type === 'once') {
    // For 'once' chores, create one instance due tomorrow
    const tomorrow = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1, 23, 59, 59, 999));
    
    if (assignmentType === 'all' && selectedMembers.length > 0) {
      // Create separate instances for each member
      selectedMembers.forEach(memberId => {
        instances.push({
          chore_id: chore.id,
          household_id: chore.household_id,
          due_date: tomorrow.toISOString(),
          assigned_to: memberId,
          status: 'pending'
        });
      });
    } else if (selectedMembers.length > 0) {
      // For single, smart, or group strategy
      let assignedTo = selectedMembers[0]; // Default to first member
      if (assignmentType === 'smart') {
        // For smart assignment, use the smart assignment algorithm
        const choreWeight = chore.smart_assignment_weight || 5; // Default to medium weight
        assignedTo = calculateSmartAssignment(selectedMembers, choreWeight, memberWorkloads) || selectedMembers[0];
      }
      
      instances.push({
        chore_id: chore.id,
        household_id: chore.household_id,
        due_date: tomorrow.toISOString(),
        assigned_to: assignedTo,
        status: 'pending'
      });
    }
  }

  return instances;
}

/**
 * Get the next Monday date (for Edge Function scheduling)
 * @param fromDate - Date to calculate from (defaults to now)
 * @returns Date object set to next Monday at start of day
 */
export function getNextMonday(fromDate: Date = new Date()): Date {
  const date = new Date(fromDate);
  const day = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
  
  // Calculate days until next Monday
  const daysUntilMonday = day === 0 ? 1 : 8 - day; // If Sunday, next Monday is 1 day; otherwise 8-day
  
  // Set to next Monday
  date.setDate(date.getDate() + daysUntilMonday);
  date.setHours(0, 0, 0, 0); // Start of day
  
  return date;
}