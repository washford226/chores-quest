/**
 * Development utilities for ChoresQuest
 * Run with: node scripts/dev-utils.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

// Sample data generators
const sampleHouseholds = [
  { name: 'The Smith Family' },
  { name: 'Casa Rodriguez' },
  { name: 'Johnson Household' },
];

const sampleChores = [
  { title: 'Take out trash', weight: 2, cadence: 'weekly', tags: ['cleaning'] },
  { title: 'Load dishwasher', weight: 1, cadence: 'daily', tags: ['kitchen', 'cleaning'] },
  { title: 'Vacuum living room', weight: 3, cadence: 'weekly', tags: ['cleaning'] },
  { title: 'Clean bathroom', weight: 4, cadence: 'weekly', tags: ['cleaning', 'bathroom'] },
  { title: 'Mow lawn', weight: 5, cadence: 'weekly', tags: ['outdoor', 'yard'] },
  { title: 'Make bed', weight: 1, cadence: 'daily', tags: ['bedroom'] },
  { title: 'Organize toys', weight: 2, cadence: 'weekly', tags: ['organizing', 'kids'] },
  { title: 'Water plants', weight: 1, cadence: 'weekly', tags: ['garden', 'care'] },
];

const sampleRewards = [
  { title: '30 min extra screen time', cost_points: 50 },
  { title: 'Choose tonight\'s dinner', cost_points: 75 },
  { title: 'Stay up 30 min late', cost_points: 100 },
  { title: '$5 allowance bonus', cost_points: 150 },
  { title: 'Friend sleepover', cost_points: 200 },
  { title: 'Family movie night pick', cost_points: 25 },
];

async function seedDatabase() {
  try {
    console.log('🌱 Seeding database with sample data...');
    
    // Note: This requires a service role key to bypass RLS
    console.log('⚠️  This script requires manual data insertion through Supabase dashboard');
    console.log('📋 Sample data to insert:');
    
    console.log('\n🏠 Sample Households:');
    sampleHouseholds.forEach((household, i) => {
      console.log(`${i + 1}. ${household.name}`);
    });
    
    console.log('\n🧹 Sample Chores:');
    sampleChores.forEach((chore, i) => {
      console.log(`${i + 1}. ${chore.title} (weight: ${chore.weight}, ${chore.cadence})`);
    });
    
    console.log('\n🎁 Sample Rewards:');
    sampleRewards.forEach((reward, i) => {
      console.log(`${i + 1}. ${reward.title} (${reward.cost_points} points)`);
    });
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  }
}

async function checkConnection() {
  try {
    console.log('🔍 Testing Supabase connection...');
    
    const { data, error } = await supabase.from('households').select('count').limit(1);
    
    if (error) {
      console.error('❌ Connection failed:', error.message);
      return false;
    }
    
    console.log('✅ Supabase connection successful!');
    console.log('📊 Database ready with new schema!');
    return true;
  } catch (error) {
    console.error('❌ Connection error:', error.message);
    return false;
  }
}

async function main() {
  console.log('🎮 ChoresQuest Development Utils\n');
  
  const isConnected = await checkConnection();
  
  if (isConnected) {
    await seedDatabase();
  } else {
    console.log('\n📝 Setup checklist:');
    console.log('1. ✅ Create Supabase project');
    console.log('2. ✅ Run supabase-schema.sql in SQL editor');
    console.log('3. ❌ Update .env with your Supabase credentials');
    console.log('4. ❌ Test connection again');
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  seedDatabase,
  checkConnection,
  sampleHouseholds,
  sampleChores,
  sampleRewards,
};
