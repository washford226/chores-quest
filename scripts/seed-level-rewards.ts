/**
 * Seed Level Rewards into Supabase
 * 
 * This script populates the level_rewards table with predefined reward templates
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

// Define level rewards with specific unlock levels
const LEVEL_REWARDS_FOR_SEEDING = [
  // Starting reward (Level 1)
  {
    unlock_level: 1,
    reward_type: 'avatar',
    reward_id: 'warrior_male',
    name: 'Warrior Avatar',
    description: 'Your first adventure companion - brave and mighty champion',
    rarity: 'common',
  },

  // Level 5 rewards
  {
    unlock_level: 5,
    reward_type: 'avatar',
    reward_id: 'archer_male',
    name: 'Archer Avatar',
    description: 'Precise and skilled ranger',
    rarity: 'common',
  },
  {
    unlock_level: 5,
    reward_type: 'theme',
    reward_id: 'village',
    name: 'Cozy Village Theme',
    description: 'Warm and welcoming village atmosphere',
    rarity: 'common',
  },

  // Level 10 rewards
  {
    unlock_level: 10,
    reward_type: 'avatar',
    reward_id: 'mage_male',
    name: 'Mage Avatar',
    description: 'Master of magical arts',
    rarity: 'common',
  },
  {
    unlock_level: 10,
    reward_type: 'theme',
    reward_id: 'nature-green',
    name: 'Nature Green Theme',
    description: 'Fresh and natural green environment',
    rarity: 'common',
  },

  // Level 15 rewards
  {
    unlock_level: 15,
    reward_type: 'avatar',
    reward_id: 'rouge_male',
    name: 'Rogue Avatar',
    description: 'Stealthy shadow dancer',
    rarity: 'rare',
  },
  {
    unlock_level: 15,
    reward_type: 'theme',
    reward_id: 'forest',
    name: 'Mystic Forest Theme',
    description: 'Enchanted woodland adventure',
    rarity: 'rare',
  },

  // Level 20 rewards
  {
    unlock_level: 20,
    reward_type: 'theme',
    reward_id: 'purple-forest',
    name: 'Purple Forest Theme',
    description: 'Mystical fairy realm',
    rarity: 'epic',
  },

  // Level 25 rewards
  {
    unlock_level: 25,
    reward_type: 'theme',
    reward_id: 'port',
    name: 'Seaside Port Theme',
    description: 'Set sail for nautical adventures',
    rarity: 'rare',
  },

  // Level 30 rewards
  {
    unlock_level: 30,
    reward_type: 'theme',
    reward_id: 'fort',
    name: 'Ancient Fort Theme',
    description: 'Defend your stronghold with honor',
    rarity: 'epic',
  },

  // Level 35 rewards
  {
    unlock_level: 35,
    reward_type: 'theme',
    reward_id: 'ocean',
    name: 'Deep Ocean Theme',
    description: 'Dive into the endless blue depths',
    rarity: 'legendary',
  },

  // Level 40 rewards
  {
    unlock_level: 40,
    reward_type: 'theme',
    reward_id: 'dungeon',
    name: 'Dark Dungeon Theme',
    description: 'Mysterious underground realm',
    rarity: 'epic',
  },
];

// Create Supabase client for Node.js environment
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   EXPO_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('   SUPABASE_SERVICE_ROLE_KEY or EXPO_PUBLIC_SUPABASE_ANON_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function seedLevelRewards() {
  console.log('🌱 Starting level rewards seeding...');
  
  try {
    // First check if rewards already exist
    const { data: existingRewards, error: fetchError } = await supabase
      .from('level_rewards')
      .select('id')
      .limit(1);

    if (fetchError) {
      console.error('❌ Error checking existing rewards:', fetchError);
      throw fetchError;
    }

    if (existingRewards && existingRewards.length > 0) {
      console.log('⚠️ Level rewards already exist in database');
      console.log('🗑️ Clearing existing rewards first...');
      
      const { error: deleteError } = await supabase
        .from('level_rewards')
        .delete()
        .not('id', 'is', null);

      if (deleteError) {
        console.error('❌ Error clearing existing rewards:', deleteError);
        throw deleteError;
      }
      
      console.log('✅ Cleared existing rewards');
    }

    // Transform level rewards to database format (they already have the right structure)
    const rewardsToInsert = LEVEL_REWARDS_FOR_SEEDING.map((reward: any) => ({
      unlock_level: reward.unlock_level,
      reward_type: reward.reward_type,
      reward_id: reward.reward_id,
      name: reward.name,
      description: reward.description || null,
      rarity: reward.rarity
    }));

    console.log(`📝 Inserting ${rewardsToInsert.length} level rewards...`);

    // Insert level rewards 
    const { data, error } = await supabase
      .from('level_rewards')
      .insert(rewardsToInsert)
      .select();

    if (error) {
      console.error('❌ Error inserting level rewards:', error);
      throw error;
    }

    console.log(`✅ Successfully inserted ${data?.length || 0} level rewards!`);
    
    // Display summary by type
    const typeCounts = rewardsToInsert.reduce((acc: any, reward: any) => {
      acc[reward.reward_type] = (acc[reward.reward_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n📊 Level Rewards Summary by Type:');
    Object.entries(typeCounts).forEach(([type, count]) => {
      console.log(`  ${type}: ${count} rewards`);
    });

    // Display summary by rarity
    const rarityCounts = rewardsToInsert.reduce((acc: any, reward: any) => {
      acc[reward.rarity] = (acc[reward.rarity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n✨ Level Rewards Summary by Rarity:');
    Object.entries(rarityCounts).forEach(([rarity, count]) => {
      console.log(`  ${rarity}: ${count} rewards`);
    });

    // Display summary by unlock level
    const levelCounts = rewardsToInsert.reduce((acc: any, reward: any) => {
      const level = reward.unlock_level;
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    console.log('\n🎯 Level Rewards Summary by Level:');
    Object.entries(levelCounts)
      .sort(([a], [b]) => parseInt(a) - parseInt(b))
      .forEach(([level, count]) => {
        console.log(`  Level ${level}: ${count} rewards`);
      });
    
  } catch (error) {
    console.error('❌ Failed to seed level rewards:', error);
    process.exit(1);
  }
}

// Main execution function
async function main() {
  console.log('🎯 ChoresQuest Level Rewards Seeding');
  console.log('=====================================\n');

  await seedLevelRewards();

  console.log('\n🎉 Level rewards seeding completed successfully!');
  console.log('\n📝 Next steps:');
  console.log('   1. Test the level reward system with the +10 XP button');
  console.log('   2. Verify avatar and theme unlocks persist to database');
  console.log('   3. Check that unlocked items appear in settings screens');
  
  process.exit(0);
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the main function
if (require.main === module) {
  main();
}

export default seedLevelRewards;