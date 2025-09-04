/**
 * Chore creation utilities for generating quest instances
 */

export interface ChoreInstance {
  chore_id: string;
  household_id: string;
  due_date: string;
  assigned_to: string | null;
  status: 'pending' | 'completed' | 'overdue' | 'skipped';
}

export interface ChoreTemplate {
  id: string;
  household_id: string;
  chore_type: 'once' | 'daily' | 'weekly' | 'monthly';
  daily_custom_days?: boolean;
  daily_days?: number[];
  weekly_frequency?: string;
  title: string;
}

/**
 * Generates quest instances for the current week based on a chore template
 * @param chore - The chore template
 * @param assignmentType - How to assign the chores ('single', 'multiple-all', 'auto-weight', 'group')
 * @param selectedMembers - Array of member IDs for assignment
 * @param currentDate - Current date (for testing purposes)
 * @returns Array of chore instances to create
 */
export function generateCurrentWeekInstances(
  chore: ChoreTemplate,
  assignmentType: string,
  selectedMembers: string[],
  currentDate: Date = new Date()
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
    const daysToGenerate = chore.daily_custom_days && chore.daily_days ? chore.daily_days : [1,2,3,4,5]; // Default Mon-Fri
    
    // Special handling for Sunday: only create instance for today, don't create full week
    // This is because Edge Function handles next week starting Sunday midnight
    const todayDay = today.getDay(); // 0=Sunday, 1=Monday, ... 6=Saturday
    
    if (todayDay === 0) {
      // Today is Sunday - only create instance for today if Sunday is in the template
      if (daysToGenerate.includes(0)) {
        // Create target date for today, using UTC to avoid timezone issues
        const targetDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999));
        
        // Determine assignment based on strategy
        let assignedTo = null;
        if (assignmentType === 'single' && selectedMembers.length > 0) {
          assignedTo = selectedMembers[0];
        } else if (assignmentType === 'multiple-all' && selectedMembers.length > 0) {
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
        } else {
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
          let assignedTo = null;
          if (assignmentType === 'single' && selectedMembers.length > 0) {
            assignedTo = selectedMembers[0];
          } else if (assignmentType === 'multiple-all' && selectedMembers.length > 0) {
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
          // For auto-weight (smart) and group strategies, leave assigned_to as null for now
          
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
  } else if (chore.chore_type === 'weekly') {
    // For weekly chores, create one instance for this week (due on Friday)
    const friday = new Date(weekStart);
    friday.setDate(weekStart.getDate() + 4); // Friday
    
    if (friday >= new Date(today.toDateString())) {
      let assignedTo = null;
      if (assignmentType === 'single' && selectedMembers.length > 0) {
        assignedTo = selectedMembers[0];
      } else if (assignmentType === 'multiple-all' && selectedMembers.length > 0) {
        // Create separate instances for each member
        selectedMembers.forEach(memberId => {
          instances.push({
            chore_id: chore.id,
            household_id: chore.household_id,
            due_date: friday.toISOString(),
            assigned_to: memberId,
            status: 'pending'
          });
        });
      } else {
        instances.push({
          chore_id: chore.id,
          household_id: chore.household_id,
          due_date: friday.toISOString(),
          assigned_to: assignedTo,
          status: 'pending'
        });
      }
    }
  } else if (chore.chore_type === 'once') {
    // For 'once' chores, create one instance due tomorrow
    const tomorrow = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1, 23, 59, 59, 999));
    
    let assignedTo = null;
    if (assignmentType === 'single' && selectedMembers.length > 0) {
      assignedTo = selectedMembers[0];
    } else if (assignmentType === 'multiple-all' && selectedMembers.length > 0) {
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
    } else {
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