# ChoresQuest 🏠⚔️

A gamified household chore management app built with React Native, Expo, and Supabase. Turn boring chores into an epic family adventure!

## Features ✨

- **Family-Friendly**: Parents and kids each have their own profiles
- **RPG Progression**: Earn XP, level up, unlock cosmetics
- **Smart Chore Distribution**: Automatic fair distribution based on chore weights
- **Household-Based Subscriptions**: One premium subscription covers the whole family
- **Photo Verification**: Kids can submit photos of completed chores
- **Parent Approval System**: Parents approve chores and award XP
- **Reward System**: Parents can set up custom rewards that kids can redeem with points

## Tech Stack 🛠️

- **Frontend**: React Native with Expo
- **Backend**: Supabase (Database, Auth, Real-time, Storage)
- **State Management**: Zustand + React Query
- **Payments**: RevenueCat (iOS & Android in-app purchases)
- **Storage**: MMKV for fast local storage

## Quick Start 🚀

### 1. Prerequisites

- Node.js 18+ 
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (Mac) or Android Studio
- Supabase account

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the SQL schema from `supabase-schema.sql` in your Supabase SQL editor
3. Get your project URL and anon key from Settings > API
4. Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Run the App

```bash
# Start the development server
npx expo start

# Run on iOS simulator
npx expo start --ios

# Run on Android emulator
npx expo start --android
```

## Project Structure 📁

```
├── app/                    # Expo Router app directory
│   ├── (tabs)/            # Tab navigation
│   └── auth/              # Authentication screens
├── lib/                   # Core utilities
│   ├── supabase.ts        # Supabase client & types
│   ├── store.ts           # Zustand state management
│   └── queries.ts         # React Query hooks
├── components/            # Reusable UI components
└── assets/               # Images, fonts, etc.
```

## Database Schema Overview 📊

- **profiles**: User profiles (parents and kids) with household membership
- **households**: Family groups with premium status  
- **chores**: Chore definitions with weight and cadence
- **chore_instances**: Daily/weekly chore assignments
- **achievements**: Achievement definitions with requirements and rewards
- **user_achievements**: User's unlocked achievements
- **achievement_progress**: Progress tracking for achievements
- **level_rewards**: Unlockable rewards at each level (avatars, themes)
- **user_level_unlocks**: User's unlocked level rewards
- **rewards**: Parent-configured custom rewards
- **reward_redemptions**: Parent-configured rewards system
- **unlockables**: Cosmetic unlocks system
- **user_unlocks**: User's cosmetic unlocks

## Next Steps 🎯

1. **Set up Supabase** - Run the schema and configure your environment
2. **Test Authentication** - Sign up and create profiles
3. **Create a Household** - Set up your first family group
4. **Add Some Chores** - Define chores with weights and schedules
5. **Set up RevenueCat** - Configure in-app purchases for premium features
6. **Deploy** - Use EAS Build for iOS/Android app stores

## Business Model 💰

- **Free**: Anyone can create an account and join households
- **Premium**: $X/month per household unlocks:
  - Unlimited chores and family members
  - Advanced chore distribution algorithms
  - Premium cosmetics and themes
  - Push notifications and reminders
  - Photo storage for chore verification
  - Custom reward creation

## Contributing 🤝

This is a personal project, but feedback and suggestions are welcome! Feel free to open issues or submit pull requests.

## License 📄

MIT License - see LICENSE file for details.