/**
 * Seed Achievement Templates into Supabase
 * 
 * This script populates the achievements table with predefined achievement templates
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';
import { ACHIEVEMENT_TEMPLATES } from '../lib/achievements/templates';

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

async function seedAchievements() {
  console.log('🌱 Starting achievement seeding...');
  
  try {
    // Transform templates to database format
    const achievementsToInsert = ACHIEVEMENT_TEMPLATES.map(template => ({
      title: template.title,
      description: template.description,
      category: template.category,
      type: template.type,
      trigger: template.trigger,
      icon: template.icon,
      color: template.color,
      rarity: template.rarity,
      requirements: template.requirements,
      points: template.points,
      hidden: template.hidden || false,
      household_id: null // Global achievements
    }));

    console.log(`📝 Inserting ${achievementsToInsert.length} achievements...`);

    // Insert achievements 
    const { data, error } = await supabase
      .from('achievements')
      .insert(achievementsToInsert)
      .select();

    if (error) {
      console.error('❌ Error inserting achievements:', error);
      throw error;
    }

    console.log(`✅ Successfully inserted ${data?.length || 0} achievements!`);
    
    // Display summary by category
    const categoryCounts = achievementsToInsert.reduce((acc, achievement) => {
      acc[achievement.category] = (acc[achievement.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n📊 Achievement Summary by Category:');
    Object.entries(categoryCounts).forEach(([category, count]) => {
      console.log(`  ${category}: ${count} achievements`);
    });

    // Display summary by rarity
    const rarityCounts = achievementsToInsert.reduce((acc, achievement) => {
      acc[achievement.rarity] = (acc[achievement.rarity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log('\n✨ Achievement Summary by Rarity:');
    Object.entries(rarityCounts).forEach(([rarity, count]) => {
      console.log(`  ${rarity}: ${count} achievements`);
    });

    console.log('\n🎉 Achievement seeding completed successfully!');

  } catch (error) {
    console.error('💥 Failed to seed achievements:', error);
    process.exit(1);
  }
}

async function checkExistingAchievements() {
  console.log('🔍 Checking existing achievements...');
  
  try {
    const { data, error } = await supabase
      .from('achievements')
      .select('id, title, category, rarity')
      .order('category', { ascending: true });

    if (error) {
      console.error('❌ Error checking achievements:', error);
      return;
    }

    if (!data || data.length === 0) {
      console.log('📭 No existing achievements found.');
      return;
    }

    console.log(`📋 Found ${data.length} existing achievements:`);
    const groupedByCategory = data.reduce((acc, achievement) => {
      if (!acc[achievement.category]) {
        acc[achievement.category] = [];
      }
      acc[achievement.category].push(achievement);
      return acc;
    }, {} as Record<string, any[]>);

    Object.entries(groupedByCategory).forEach(([category, achievements]) => {
      console.log(`\n  ${category.toUpperCase()}:`);
      achievements.forEach(achievement => {
        console.log(`    • ${achievement.title} (${achievement.rarity})`);
      });
    });

  } catch (error) {
    console.error('💥 Failed to check existing achievements:', error);
  }
}

async function main() {
  console.log('🚀 Achievement Database Setup');
  console.log('=============================\n');

  // Check what's already in the database
  await checkExistingAchievements();
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Seed the achievements
  await seedAchievements();
  
  console.log('\n' + '='.repeat(50) + '\n');
  
  // Check final state
  console.log('🏁 Final State:');
  await checkExistingAchievements();
}

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

export { checkExistingAchievements, seedAchievements };
