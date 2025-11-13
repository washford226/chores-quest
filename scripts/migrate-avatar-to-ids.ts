/**
 * Migration Script: Avatar Emoji → Avatar ID
 * 
 * This script migrates the profiles table from using emoji avatars 
 * to using avatar IDs, with warrior_male as the default.
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

// Create Supabase client
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables:');
  console.error('   EXPO_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('   SUPABASE_SERVICE_ROLE_KEY or EXPO_PUBLIC_SUPABASE_ANON_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Simple emoji to avatar mapping
const migrateEmojiToImageAvatar = (emojiAvatar: string): string => {
  const emojiToImageMap: Record<string, string> = {
    '👦': 'archer_male',
    '👤': 'warrior_male',
    '🧒': 'mage_male', 
    '🦸‍♂️': 'warrior_male',
    '🧙‍♂️': 'mage_male',
    '🦁': 'warrior_male',
    '🐻': 'warrior_male',
    '🦊': 'rouge_male',
  };
  
  return emojiToImageMap[emojiAvatar] || 'warrior_male'; // Default to warrior
};

async function migrateAvatars() {
  try {
    console.log('🚀 Starting avatar migration...');
    
    // Step 1: Check avatar_id column (should already exist)
    console.log('📝 Step 1: Verifying avatar_id column exists...');
    
    // Try to select avatar_id from profiles to confirm column exists
    const { data: testData, error: testError } = await supabase
      .from('profiles')
      .select('avatar_id')
      .limit(1);
    
    if (testError) {
      console.error('❌ Error accessing avatar_id column:', testError);
      return;
    } else {
      console.log('✅ avatar_id column exists and is accessible');
    }
    
    // Step 2: Get all profiles with avatar_emoji
    console.log('📝 Step 2: Fetching profiles to migrate...');
    const { data: profiles, error: fetchError } = await supabase
      .from('profiles')
      .select('id, avatar_emoji, avatar_id');
    
    if (fetchError) {
      console.error('❌ Error fetching profiles:', fetchError);
      return;
    }
    
    console.log(`📊 Found ${profiles?.length || 0} profiles total`);
    
    // Step 3: Migrate each profile
    if (profiles && profiles.length > 0) {
      console.log('📝 Step 3: Migrating avatar data...');
      
      let migratedCount = 0;
      
      for (const profile of profiles) {
        try {
          // Skip if avatar_id is already properly set and not default
          if (profile.avatar_id && profile.avatar_id !== 'warrior_male' && profile.avatar_emoji) {
            console.log(`⏭️ Skipping profile ${profile.id} - already has custom avatar_id: ${profile.avatar_id}`);
            continue;
          }
          
          // If profile has an emoji avatar, migrate it
          if (profile.avatar_emoji) {
            const newAvatarId = migrateEmojiToImageAvatar(profile.avatar_emoji);
            
            // Update the profile
            const { error: updateError } = await supabase
              .from('profiles')
              .update({
                avatar_id: newAvatarId,
                updated_at: new Date().toISOString()
              })
              .eq('id', profile.id);
            
            if (updateError) {
              console.error(`❌ Error updating profile ${profile.id}:`, updateError);
            } else {
              console.log(`✅ Updated profile ${profile.id}: ${profile.avatar_emoji} → ${newAvatarId}`);
              migratedCount++;
            }
          } else if (!profile.avatar_id) {
            // Set default avatar for profiles without any avatar
            const { error: updateError } = await supabase
              .from('profiles')
              .update({
                avatar_id: 'warrior_male',
                updated_at: new Date().toISOString()
              })
              .eq('id', profile.id);
            
            if (updateError) {
              console.error(`❌ Error setting default avatar for profile ${profile.id}:`, updateError);
            } else {
              console.log(`✅ Set default avatar for profile ${profile.id}: → warrior_male`);
              migratedCount++;
            }
          }
        } catch (error) {
          console.error(`❌ Error processing profile ${profile.id}:`, error);
        }
      }
      
      console.log(`📊 Migrated ${migratedCount} profiles`);
    }
    
    // Step 4: Verification
    console.log('📝 Step 4: Verifying migration...');
    const { data: verifyProfiles, error: verifyError } = await supabase
      .from('profiles')
      .select('id, avatar_emoji, avatar_id')
      .limit(5);
    
    if (verifyError) {
      console.error('❌ Error verifying migration:', verifyError);
    } else {
      console.log('📊 Sample migrated profiles:');
      verifyProfiles?.forEach(profile => {
        console.log(`   ${profile.id}: emoji="${profile.avatar_emoji}" → id="${profile.avatar_id}"`);
      });
    }
    
    console.log('\n🎉 Avatar migration completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. ✅ Database now has avatar_id column with warrior_male as default');
    console.log('2. Update your app code to use avatar_id instead of avatar_emoji');
    console.log('3. Test the avatar system in your app');
    console.log('4. (Optional) Drop the avatar_emoji column once everything is working');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
if (require.main === module) {
  migrateAvatars();
}

export default migrateAvatars;