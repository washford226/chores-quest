#!/bin/bash

# Supabase Edge Function Deployment Script
# This script sets up the weekly quest generation system

echo "🚀 Setting up Weekly Quest Generation System"
echo "=============================================="

# Step 1: Deploy the Edge Function
echo "📦 Deploying Edge Function..."
supabase functions deploy weekly-quest-generator --project-ref YOUR_PROJECT_REF

if [ $? -ne 0 ]; then
    echo "❌ Edge Function deployment failed!"
    exit 1
fi

echo "✅ Edge Function deployed successfully!"

# Step 2: Set Environment Variables
echo "🔧 Setting environment variables..."
read -p "Enter your Supabase URL: " SUPABASE_URL
read -s -p "Enter your Service Role Key: " SERVICE_ROLE_KEY
echo

supabase secrets set SUPABASE_URL="$SUPABASE_URL" --project-ref YOUR_PROJECT_REF
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" --project-ref YOUR_PROJECT_REF

echo "✅ Environment variables set!"

# Step 3: Run Database Migration
echo "🗄️  Running database migration..."
supabase db push

if [ $? -ne 0 ]; then
    echo "❌ Database migration failed!"
    exit 1
fi

echo "✅ Database migration completed!"

# Step 4: Test the Function
echo "🧪 Testing the Edge Function..."
supabase functions invoke weekly-quest-generator --project-ref YOUR_PROJECT_REF

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "Next steps:"
echo "1. Set up pg_cron in your Supabase dashboard (requires admin access)"
echo "2. Run the weekly-quest-scheduler.sql migration"
echo "3. Configure the automatic weekly trigger"
echo ""
echo "Manual trigger URL:"
echo "https://YOUR_PROJECT_REF.supabase.co/functions/v1/weekly-quest-generator"
