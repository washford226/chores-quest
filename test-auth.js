// Auth signup test script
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

async function testAuth() {
  console.log('Testing auth signup...');
  
  // Generate a unique test email
  const testEmail = `test${Date.now()}@example.com`;
  const testPassword = 'testpass123';
  
  console.log(`Attempting signup with: ${testEmail}`);
  
  try {
    const { data, error } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword,
    });
    
    if (error) {
      console.error('❌ Auth signup error:', error);
      console.error('Error code:', error.status);
      console.error('Error message:', error.message);
    } else {
      console.log('✅ Auth signup successful!');
      console.log('User ID:', data.user?.id);
      console.log('Email confirmed:', data.user?.email_confirmed_at ? 'Yes' : 'No');
      console.log('Session created:', data.session ? 'Yes' : 'No');
      
      // Clean up - try to delete the test user (this will likely fail, but that's ok)
      if (data.session) {
        await supabase.auth.signOut();
      }
    }
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

testAuth().catch(console.error);
