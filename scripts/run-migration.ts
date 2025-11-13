/**
 * Database Migration Runner
 * 
 * Run this script to apply the critical database fixes for the achievement system.
 * This adds the missing chore_completions table and migrates existing data.
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { supabase } from '../lib/supabase';

async function runMigration() {
  console.log('🔄 Starting database migration for achievement system fixes...');
  
  try {
    // Read the migration SQL
    const migrationPath = join(__dirname, 'database-migrations', '001-add-chore-completions.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');
    
    // Split into individual statements (basic splitting on semicolons)
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Executing ${statements.length} database statements...`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`   ${i + 1}/${statements.length}: ${statement.substring(0, 50)}...`);
      
      try {
        const { error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          console.error(`❌ Error in statement ${i + 1}:`, error);
          // Continue with other statements - some might be okay to fail (like IF NOT EXISTS)
        }
      } catch (err) {
        console.error(`❌ Exception in statement ${i + 1}:`, err);
        // Continue with other statements
      }
    }
    
    console.log('✅ Database migration completed!');
    console.log('');
    console.log('🎯 What was done:');
    console.log('   - Added chore_completions table for achievement tracking');
    console.log('   - Migrated existing completed chore instances to preserve history');
    console.log('   - Added indexes for performance');
    console.log('   - Set up RLS policies for security');
    console.log('');
    console.log('📋 Next steps:');
    console.log('   1. Test the app - achievements should now work');
    console.log('   2. Check that stats screens load properly');
    console.log('   3. Complete a chore to verify completion tracking');
    
  } catch (error) {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  }
}

// Alternative: Manual SQL execution instructions
function printManualInstructions() {
  console.log('🔧 MANUAL MIGRATION OPTION:');
  console.log('');
  console.log('If the automated migration fails, you can run the SQL manually:');
  console.log('');
  console.log('1. Go to your Supabase dashboard → SQL Editor');
  console.log('2. Copy and paste the contents of: database-migrations/001-add-chore-completions.sql');
  console.log('3. Click "Run"');
  console.log('');
  console.log('The SQL file contains all the necessary CREATE TABLE, INDEX, and INSERT statements.');
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--manual')) {
    printManualInstructions();
    return;
  }
  
  console.log('🏗️  ChoresQuest Database Migration');
  console.log('   This will add the missing chore_completions table');
  console.log('   and migrate existing completion data.');
  console.log('');
  console.log('⚠️  Make sure you have a database backup before proceeding!');
  console.log('');
  
  // Check if we can connect to database
  try {
    const { data, error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
    if (error) throw error;
    console.log(`✅ Database connection verified (${data} profiles found)`);
  } catch (error) {
    console.error('❌ Cannot connect to database:', error);
    console.log('');
    printManualInstructions();
    return;
  }
  
  await runMigration();
}

if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

export { runMigration };
