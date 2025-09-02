// Quick database test script
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDatabase() {
  console.log('Testing database connection...');
  
  // Test 1: Check if households table exists and is accessible
  console.log('\n1. Testing households table...');
  const { data: householdsData, error: householdsError } = await supabase
    .from('households')
    .select('*')
    .limit(1);
    
  if (householdsError) {
    console.error('Households table error:', householdsError);
  } else {
    console.log('✅ Households table accessible, rows:', householdsData?.length || 0);
  }
  
  // Test 2: Check if profiles table exists and is accessible
  console.log('\n2. Testing profiles table...');
  const { data: profilesData, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .limit(1);
    
  if (profilesError) {
    console.error('Profiles table error:', profilesError);
  } else {
    console.log('✅ Profiles table accessible, rows:', profilesData?.length || 0);
  }
  
  // Test 3: Try to create a household (will fail due to auth, but shows structure)
  console.log('\n3. Testing household insert (structure check)...');
  const { data: insertTest, error: insertError } = await supabase
    .from('households')
    .insert({
      name: 'Test Household',
      created_by: 'test-user-id',
      invite_code: 'TEST01',
    })
    .select();
    
  if (insertError) {
    console.log('Insert error (expected):', insertError.message);
    console.log('Error code:', insertError.code);
    console.log('Error details:', insertError.details);
  } else {
    console.log('✅ Insert successful (unexpected)', insertTest);
  }
  
  // Test 4: Check auth
  console.log('\n4. Testing auth...');
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) {
    console.log('No authenticated user (expected):', authError.message);
  } else {
    console.log('Current user:', authData.user?.email);
  }
  
  console.log('\nTest completed.');
}

testDatabase().catch(console.error);
