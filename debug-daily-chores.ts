// Debug script to match the exact chore generation scenario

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

interface ChoreInstance {
  chore_id: string;
  household_id: string;
  due_date: string;
  assigned_to: string;
  status: 'pending' | 'completed' | 'overdue' | 'skipped';
  week_identifier?: string;
}

function generateCurrentWeekInstances(
  chore: any,
  assignmentType: string,
  selectedMembers: string[],
  currentDate: Date = new Date()
): ChoreInstance[] {
  const today = new Date(currentDate);
  const currentDayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
  
  console.log('=== DEBUG INFO ===');
  console.log('Current date:', today.toISOString());
  console.log('Current day of week:', currentDayOfWeek);
  
  const instances: ChoreInstance[] = [];
  
  if (chore.chore_type === 'daily') {
    const daysToGenerate = chore.daily_custom_days 
      ? (chore.daily_days || [])
      : [1,2,3,4,5];
    
    const weekIdentifier = getCurrentWeekIdentifier(currentDate);
    console.log('Week identifier:', weekIdentifier);
    console.log('Days to generate:', daysToGenerate);
    
    const todayDay = today.getDay();
    console.log('Today day:', todayDay);
    
    if (todayDay === 0) {
      console.log('Sunday handling...');
    } else {
      const daysUntilSaturday = 6 - todayDay;
      console.log('Days until Saturday:', daysUntilSaturday);
      
      for (let i = 0; i <= daysUntilSaturday; i++) {
        const targetDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + i, 23, 59, 59, 999));
        const jsDay = targetDate.getUTCDay();
        
        console.log(`Day ${i}: ${targetDate.toISOString()} (Day of week: ${jsDay})`);
        console.log(`  - Is day ${jsDay} in daysToGenerate? ${daysToGenerate.includes(jsDay)}`);
        
        if (daysToGenerate.includes(jsDay)) {
          console.log(`  - Creating instance for ${targetDate.toISOString()}`);
          if (selectedMembers.length > 0) {
            instances.push({
              chore_id: chore.id,
              household_id: chore.household_id,
              due_date: targetDate.toISOString(),
              assigned_to: selectedMembers[0],
              status: 'pending',
              // Only add week_identifier for weekly chores
              ...(chore.chore_type === 'weekly' && { week_identifier: weekIdentifier })
            });
          }
        }
      }
    }
  }
  
  return instances;
}

// Test with exact scenario
const wednesday = new Date('2025-10-01T10:00:00.000Z');
const mockChore = {
  id: 'chore-123',
  household_id: 'household-456',
  chore_type: 'daily',
  daily_custom_days: true,
  daily_days: [1, 2, 3, 4, 5, 6], // Monday through Saturday
  title: 'Test Daily Chore'
};

const instances = generateCurrentWeekInstances(
  mockChore,
  'smart',
  ['member-1'],
  wednesday
);

console.log('\n=== RESULTS ===');
console.log('Generated instances:', instances.length);
instances.forEach((instance, index) => {
  const date = new Date(instance.due_date);
  console.log(`${index + 1}. ${instance.due_date} (${date.toDateString()}, day ${date.getUTCDay()})`);
});