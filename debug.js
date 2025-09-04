const { generateCurrentWeekInstances } = require('./lib/utils/choreUtils.ts');

const allDaysChore = {
  id: 'chore-all-days',
  household_id: 'household-456',
  chore_type: 'daily',
  daily_custom_days: true,
  daily_days: [0, 1, 2, 3, 4, 5, 6],
  title: 'All Days Chore'
};

const monday = new Date('2025-09-01T10:00:00.000Z');
console.log('Testing with Monday:', monday.toDateString(), 'Day:', monday.getDay());

const instances = generateCurrentWeekInstances(allDaysChore, 'auto-weight', [], monday);

console.log('Generated', instances.length, 'instances:');
instances.forEach((inst, i) => {
  const date = new Date(inst.due_date);
  console.log(`${i}: ${date.toDateString()} (Day ${date.getDay()}) - ${inst.due_date}`);
});

// Check for next Sunday specifically
const nextSunday = new Date('2025-09-07');
const hasNextSunday = instances.some(instance => {
  const dueDate = new Date(instance.due_date);
  return dueDate.toDateString() === nextSunday.toDateString();
});

console.log('Has next Sunday (Sept 7):', hasNextSunday);
console.log('Next Sunday date string:', nextSunday.toDateString());
