# Weekly Quest Generator Edge Function

This Supabase Edge Function automatically generates weekly quest instances based on quest templates.

## Features

- **Automatic Scheduling**: Runs weekly to create new quest instances
- **Smart Assignment**: Distributes quests based on current workload
- **Flexible Recurrence**: Supports daily, weekly, and monthly patterns
- **Error Handling**: Comprehensive logging and error tracking
- **Performance Optimized**: Efficient batch processing

## Deployment

```bash
# Deploy the Edge Function
supabase functions deploy weekly-quest-generator

# Set up environment variables
supabase secrets set SUPABASE_URL=your_supabase_url
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Test the function
supabase functions invoke weekly-quest-generator
```

## Scheduling with pg_cron

After deploying, set up the automatic weekly trigger:

```sql
-- Run every Sunday at 11:59 PM (just before the week starts)
SELECT cron.schedule(
    'weekly-quest-generation',
    '59 23 * * 0',
    $$
    SELECT net.http_post(
        url := 'https://your-project.supabase.co/functions/v1/weekly-quest-generator',
        headers := '{"Authorization": "Bearer ' || current_setting('app.service_role_key') || '"}',
        body := '{}'::jsonb
    );
    $$
);
```

## Manual Trigger

You can also trigger the function manually:

```bash
curl -X POST 'https://your-project.supabase.co/functions/v1/weekly-quest-generator' \
  -H 'Authorization: Bearer YOUR_SERVICE_ROLE_KEY' \
  -H 'Content-Type: application/json'
```

## Monitoring

Check the `quest_generation_log` table to monitor function execution:

```sql
SELECT * FROM quest_generation_log 
ORDER BY created_at DESC 
LIMIT 10;
```
