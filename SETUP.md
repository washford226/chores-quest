# ChoresQuest Setup Checklist ✅

## Phase 1: Core Setup (30 minutes)

### 1. Supabase Project Setup
- [ ] Go to [supabase.com](https://supabase.com) and create a new project
- [ ] Wait for database to initialize (2-3 minutes)
- [ ] Go to Settings → API and copy your Project URL and anon public key
- [ ] Update `.env` file with your credentials:
  ```
  EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
  EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
  ```

### 2. Database Schema
- [ ] Go to your Supabase project → SQL Editor
- [ ] Copy and paste the contents of `supabase-schema.sql`
- [ ] Run the SQL (creates all tables, RLS policies, and sample data)

### 3. Test Connection
- [ ] Run `npm run dev-utils` to test your Supabase connection
- [ ] Should see "✅ Supabase connection successful!"

### 4. Test the App
- [ ] Run `npx expo start`
- [ ] Open in iOS Simulator or Android Emulator
- [ ] Create an account and test the auth flow

## Phase 2: Basic Features (1-2 hours)

### 5. Household Setup
- [ ] Create your first household in the app
- [ ] Add family member profiles (kids and parents)
- [ ] Test profile switching

### 6. Chore Management
- [ ] Create sample chores with different weights
- [ ] Test chore assignment system
- [ ] Submit a completed chore with photo

## Phase 3: Advanced Features (Later)

### 7. RevenueCat Setup (Optional)
- [ ] Create RevenueCat account
- [ ] Set up subscription products
- [ ] Configure iOS/Android in-app purchases
- [ ] Add RevenueCat keys to `.env`

### 8. Push Notifications
- [ ] Configure Expo push notifications
- [ ] Set up notification scheduling
- [ ] Test chore reminders

### 9. Deployment
- [ ] Set up EAS Build
- [ ] Create App Store/Play Store listings
- [ ] Configure production environment

## Quick Start Commands

```bash
# Install dependencies
npm install

# Test Supabase connection
npm run dev-utils

# Start development server
npx expo start

# Run on specific platform
npx expo start --ios
npx expo start --android
```

## Troubleshooting

**Connection Issues:**
- Double-check your Supabase URL and API key
- Make sure your `.env` file is not committed to git
- Ensure the database schema has been run

**Auth Problems:**
- Check if RLS policies are enabled
- Verify the auth trigger function was created
- Check Supabase Auth settings

**App Crashes:**
- Run `npx expo install --check` to fix dependency issues
- Clear metro cache: `npx expo r -c`
- Check Expo logs for specific errors

## Next Steps After Basic Setup

1. **Customize the UI** - Update colors, fonts, and styling to match your brand
2. **Add More Chore Types** - Implement recurring, seasonal, or special chores  
3. **Enhanced Rewards** - Photo rewards, point multipliers, special achievements
4. **Family Dashboard** - Progress tracking, leaderboards, family stats
5. **Smart Distribution** - ML-based chore assignment based on preferences and history

## Support

- Check the README.md for detailed documentation
- Look at the database schema in `supabase-schema.sql`
- Review the React Query hooks in `lib/queries.ts`
- Expo documentation: https://docs.expo.dev/
- Supabase documentation: https://supabase.com/docs
