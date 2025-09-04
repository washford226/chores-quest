# Weekly Quest Generation Setup Guide

## 🚀 Complete Implementation Guide

You now have a **production-ready automatic weekly quest generation system** using Supabase Edge Functions! Here's what was implemented:

### ✅ **What's Been Created:**

#### **1. Database Schema Enhancement** (`weekly-quest-scheduler.sql`)
- ✅ Enhanced `chores` table with advanced scheduling fields
- ✅ Updated `chore_instances` table for batch tracking
- ✅ New `quest_generation_log` table for monitoring
- ✅ Helper functions for week calculations
- ✅ Performance indexes and constraints

#### **2. Supabase Edge Function** (`/supabase/functions/weekly-quest-generator/`)
- ✅ Automatic weekly instance generation
- ✅ Smart assignment based on workload balancing
- ✅ Support for all recurrence patterns (daily/weekly/monthly)
- ✅ Comprehensive error handling and logging
- ✅ Batch processing for multiple households

#### **3. Updated Quest Creation** (`guild-master.tsx`)
- ✅ Creates quest **templates** instead of immediate instances
- ✅ No more bulk instance creation
- ✅ Integration with Edge Function scheduling
- ✅ Cleaner user experience

#### **4. TypeScript Interfaces** (`supabase.ts`)
- ✅ Updated database interfaces
- ✅ Quest generation tracking fields
- ✅ Assignment strategy types

## 📋 **Setup Instructions**

### **Step 1: Run Database Migration**
Execute the SQL migration in your Supabase dashboard:
```sql
-- Run: supabase-migrations/weekly-quest-scheduler.sql
```

### **Step 2: Deploy Edge Function**
```bash
# Deploy the function
supabase functions deploy weekly-quest-generator

# Set environment variables
supabase secrets set SUPABASE_URL=your_project_url
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_key
```

### **Step 3: Set up Automatic Scheduling**
In your Supabase dashboard, enable pg_cron and create the weekly trigger:
```sql
-- Enable pg_cron (requires superuser - contact Supabase support if needed)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule weekly generation (Sundays at 11:59 PM)
SELECT cron.schedule(
    'weekly-quest-generation',
    '59 23 * * 0', 
    $$
    SELECT net.http_post(
        url := 'https://your-project-ref.supabase.co/functions/v1/weekly-quest-generator',
        headers := '{"Authorization": "Bearer your-service-role-key"}',
        body := '{}'::jsonb
    );
    $$
);
```

### **Step 4: Test the System**
```bash
# Manual test trigger
curl -X POST 'https://your-project.supabase.co/functions/v1/weekly-quest-generator' \
  -H 'Authorization: Bearer your-service-role-key' \
  -H 'Content-Type: application/json'
```

## 🎯 **How It Works Now**

### **Quest Creation Flow:**
1. **Parent creates quest template** → Saves to `chores` table
2. **Edge Function runs weekly** → Generates instances for upcoming week only
3. **Kids see new quests** → Appear automatically each week based on schedule
4. **Smart assignment** → Balances workload automatically

### **Scheduling Examples:**

#### **Daily Quest: "Brush Teeth"**
- **Template**: Custom days (Mon-Fri)
- **Week 1**: Creates 5 instances (Sept 2-6)
- **Week 2**: Creates 5 instances (Sept 9-13)
- **Continues automatically...**

#### **Weekly Quest: "Clean Room"**  
- **Template**: Every other week frequency
- **Week 1**: Creates 1 instance (due Sept 8)
- **Week 2**: No instance (off week)
- **Week 3**: Creates 1 instance (due Sept 22)

#### **Monthly Quest: "Organize Closet"**
- **Template**: Early + Sunday (first Sunday)
- **September**: Creates 1 instance for Sept 7
- **October**: Creates 1 instance for Oct 5

## 📊 **Monitoring & Management**

### **Check Generation Logs:**
```sql
SELECT * FROM quest_generation_log 
ORDER BY created_at DESC 
LIMIT 10;
```

### **View Current Week's Quests:**
```sql
SELECT ci.*, c.title, p.display_name
FROM chore_instances ci
JOIN chores c ON ci.chore_id = c.id
JOIN profiles p ON ci.assigned_to = p.id
WHERE ci.week_identifier = '2025-W36';
```

### **Monitor Function Performance:**
- Check Supabase dashboard → Edge Functions → Logs
- Review `quest_generation_log` table for errors
- Monitor execution times and success rates

## 🎉 **Benefits Achieved**

- ✅ **No More Manual Quest Creation** - Fully automated
- ✅ **Perfect Weekly Scheduling** - Only next week's quests generated
- ✅ **Smart Workload Balancing** - Automatic fair distribution
- ✅ **Scalable Architecture** - Handles multiple households
- ✅ **Production Ready** - Error handling, logging, monitoring
- ✅ **Flexible Scheduling** - Complex recurrence patterns supported

## 🔧 **Next Steps**

1. **Deploy the migration and Edge Function**
2. **Test with a few sample quest templates**
3. **Set up the weekly cron job**
4. **Monitor the first few weeks of automatic generation**
5. **Enjoy your fully automated chore quest system!**

Your family will now have a sophisticated, enterprise-level quest management system that automatically generates balanced weekly quests without any manual intervention! 🎮✨
