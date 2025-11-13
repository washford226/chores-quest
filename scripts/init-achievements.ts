/**
 * Initialize Achievement System
 * 
 * Script to populate the database with achievement templates
 */

import { ACHIEVEMENT_TEMPLATES } from '../lib/achievements/templates';
import { AchievementTemplate } from '../lib/achievements/types';
import { supabase } from '../lib/supabase';

async function initializeAchievements() {
  console.log('🎯 Initializing Achievement System...');

  try {
    // Check if achievements already exist
    const { data: existingAchievements, error: checkError } = await supabase
      .from('achievements')
      .select('id')
      .limit(1);

    if (checkError) {
      console.error('❌ Error checking existing achievements:', checkError);
      return;
    }

    if (existingAchievements && existingAchievements.length > 0) {
      console.log('✅ Achievements already initialized');
      return;
    }

    // Convert templates to database format
    const achievements = ACHIEVEMENT_TEMPLATES.map((template: AchievementTemplate) => ({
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
      household_id: null, // Global achievements
    }));

    // Insert achievements into database
    const { data, error } = await supabase
      .from('achievements')
      .insert(achievements)
      .select();

    if (error) {
      console.error('❌ Error inserting achievements:', error);
      return;
    }

    console.log(`✅ Successfully initialized ${data?.length || 0} achievements!`);
    
    // Log achievement breakdown
    const categories = [...new Set(ACHIEVEMENT_TEMPLATES.map(a => a.category))];
    const rarities = [...new Set(ACHIEVEMENT_TEMPLATES.map(a => a.rarity))];
    
    console.log('\n📊 Achievement Breakdown:');
    console.log(`Categories: ${categories.join(', ')}`);
    console.log(`Rarities: ${rarities.join(', ')}`);
    console.log(`Total Points Available: ${ACHIEVEMENT_TEMPLATES.reduce((sum, a) => sum + a.points, 0)}`);

  } catch (error) {
    console.error('❌ Failed to initialize achievements:', error);
  }
}

// Run if called directly
if (require.main === module) {
  initializeAchievements().then(() => {
    process.exit(0);
  }).catch(error => {
    console.error(error);
    process.exit(1);
  });
}

export { initializeAchievements };
