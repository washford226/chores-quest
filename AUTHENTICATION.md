# Chores Quest - Authentication System

## Overview
Kid-friendly authentication system where parents create households and kids use profile selector without needing email addresses. Built for COPPA compliance and better family UX.

## System Architecture

### Authentication Model
- **Parents**: Real accounts with email/password + household creation
- **Kids**: Profiles within household, no email required
- **Device Sessions**: Multi-device household access via invite codes

### Core Components

#### 1. Profile Selector (`/auth/profile-selector.tsx`)
- Netflix-style profile selection for family members
- PIN entry for parents (access to Guild Master mode)
- Optional PINs for kids who want extra security
- Join household and add profile functionality

#### 2. Parent Authentication
- **Parent Sign In** (`/auth/parent-signin.tsx`): Email/password login
- **Parent Sign Up** (`/auth/parent-signup.tsx`): Complete household creation flow
  - Parent account creation (Supabase Auth)
  - Household record creation with invite code
  - Admin parent profile creation
  - PIN setup for parent access

#### 3. Household Management
- **Join Household** (`/auth/join-household.tsx`): 6-character invite code entry
- **Add/Edit Kid Profile** (`/auth/add-edit-kid-profile.tsx`): Profile creation with avatar selection
- **Household Settings** (`/auth/household-settings.tsx`): Manage profiles and settings

#### 4. State Management
- **App State** (`/store/appState.ts`): Zustand + AsyncStorage for persistence
- Stores current household, current profile, authentication status
- Cross-device profile persistence

### Database Schema

```sql
-- Households table
households {
  id: uuid (primary key)
  name: text
  invite_code: text (unique, 6 chars)
  created_at: timestamp
}

-- Profiles table (both parents and kids)
profiles {
  id: uuid (primary key)
  household_id: uuid (foreign key)
  display_name: text
  avatar_emoji: text
  profile_type: 'parent' | 'kid'
  role: 'admin' | 'member' (nullable)
  pin_hash: text (nullable)
  auth_user_id: uuid (nullable, for parents only)
  created_at: timestamp
}

-- Device sessions for multi-device access
device_sessions {
  id: uuid (primary key)
  household_id: uuid (foreign key)
  device_name: text
  platform: text
  last_used: timestamp
  created_at: timestamp
}

-- Household invites (for tracking invite usage)
household_invites {
  id: uuid (primary key)
  household_id: uuid (foreign key)
  invite_code: text
  used_by_device: text (nullable)
  used_at: timestamp (nullable)
  created_at: timestamp
}
```

### User Flow

1. **First Time Users**:
   - App opens → Profile Selector (no household)
   - Options: Join Household (kids) or Parent Sign In/Up

2. **Parent Creates Household**:
   - Parent Sign Up → Create household → Set PIN → Profile created
   - Get invite code to add to other devices

3. **Kids Join**:
   - Use 6-character invite code → Profile Selector → Select/Create profile

4. **Daily Usage**:
   - Open app → Profile Selector → Tap profile → Enter PIN (if required) → Main App

### Key Features

- **COPPA Compliant**: Kids don't provide email/personal info
- **Multi-Device**: Same household accessible on multiple devices
- **Parent Controls**: Parents manage all profiles and settings
- **Security**: Optional PINs for profiles, required PIN for parent mode
- **RPG Theme**: Avatars, quest terminology, adventure theming
- **Offline Ready**: State persisted locally with AsyncStorage

### Implementation Status

✅ **Complete**:
- Profile selector with PIN handling
- Parent authentication (sign in/up)
- Household creation with invite codes
- Kid profile management (add/edit/delete)
- Join household via invite code
- State management with persistence
- Database schema and types

🔄 **Next Steps**:
- Integrate with actual Supabase data (currently using mock data)
- Implement proper PIN hashing/verification
- Add household settings (rename, regenerate codes)
- Device management and session handling
- Profile avatar customization
- Proper error handling and loading states

### Files Created/Modified

**New Authentication Files**:
- `/app/auth/profile-selector.tsx` - Main profile selection screen
- `/app/auth/parent-signin.tsx` - Parent email/password login
- `/app/auth/parent-signup.tsx` - Household creation flow
- `/app/auth/join-household.tsx` - Join via invite code
- `/app/auth/add-edit-kid-profile.tsx` - Kid profile management
- `/app/auth/household-settings.tsx` - Household management
- `/store/appState.ts` - Global state management
- `/app/index.tsx` - Auth routing and loading

**Updated Core Files**:
- `/lib/supabase.ts` - Database types and schema
- `/app/_layout.tsx` - Auth state integration
- `/app/(tabs)/_layout.tsx` - Role-based navigation

This system provides a smooth, kid-friendly onboarding experience while maintaining security and parental controls.
