# ChoresQuest

A gamified household chore management app built with React Native, Expo, and Supabase — and a practical showcase of my Software QA skills, especially around testing modern mobile apps, APIs, and data-heavy workflows.

## About Me (QA Focus)

I'm a Software QA Engineer focusing on:

- Functional and exploratory testing of mobile and web apps  
- Test design (boundary, equivalence partitioning, risk-based testing)  
- API testing (REST/JSON, authentication flows, error handling)  
- Data validation against SQL-backed schemas  
- Creating clear bug reports and collaborating with devs to ship quality features  

This project is one of my primary portfolio apps for demonstrating how I think about quality in a real product.

---

## What This App Does

ChoresQuest turns family chores into a lightweight RPG:

- **Parent & Kid Profiles**: Separate flows, permissions, and PIN-protected parent actions  
- **Households**: Each family is a household with its own members, chores, and rewards  
- **Quests (Chores)**: Recurring and one-off chores with difficulty and point values  
- **Rewards / Prizes**: Kids can earn and redeem prizes based on points or completion streaks  
- **Progress Tracking**: XP, streaks, and prize progress per profile  

Tech stack:

- **Frontend**: React Native + Expo Router  
- **Backend**: Supabase (Postgres, Auth, Storage)  
- **State**: Zustand + React Query  
- **Platform**: iOS / Android (via Expo)

---

## QA & Testing Highlights

Here are some of the concrete QA areas I’ve focused on in this project:

### 1. Authentication & Profiles

- Scenarios:
  - Parent sign-up, household creation, and PIN setup  
  - Parent sign-in and profile selection  
  - Kid profile creation, editing, and protection rules  
- What I test:
  - Input validation (email, password rules, PIN format)  
  - Error messaging from Supabase auth (invalid credentials, duplicates)  
  - Navigation correctness (e.g., redirecting to correct tabs/profile selector)

### 2. Prize / Reward System

- Schema: `prizes`, `prize_progress`, `prize_redemptions`, `profiles`, `households` (see `tables.md`)
- Scenarios:
  - Create a prize that targets one or multiple kids (`eligible_user_ids` array)  
  - Points-based vs completion-based prizes  
  - Cooldowns, max redemptions per period, age-based constraints  
- What I test:
  - UI validation (required fields, invalid values)  
  - Server-side validation via Postgres constraints (e.g., `prizes_points_logic`, `prizes_target_scope_check`)  
  - Data integrity when multiple children are eligible for the same prize  

### 3. Chores / Quests

- Scenarios:
  - Creating chores with different recurrence types: once, daily, weekly, monthly  
  - Assigning chores to one member, multiple members, or smart assignment strategies  
  - Generating chore instances and verifying due dates and statuses  
- What I test:
  - Correct instance generation (dates, frequency, assignment)  
  - Status transitions (`pending` → `completed` / `overdue` / `skipped`)  
  - Point attribution in `chore_completions` and related aggregates  

### 4. Database & API Validation

Using the schema in `tables.md` as a spec:

- Verify:
  - Constraints (CHECK, FK, NOT NULL, enums) behave as expected under edge cases  
  - Inserts/updates from the app respect data rules (e.g., completion periods, age logic)  
  - Relationships between `profiles`, `households`, `chores`, `prizes`, and progress tables  
- Tools:
  - Supabase SQL editor  
  - API logs and network inspector in the Expo dev tools  

---

## Example Test Ideas

A few example test scenarios I design for this app:

- **Prize creation with multiple kids**
  - Given 3 kid profiles and 1 parent profile in a household  
  - When a parent creates a prize and selects 2 kids  
  - Then `eligible_user_ids` should contain exactly those 2 kid profile IDs, and the parent ID should never appear.

- **Completion-based prize validation**
  - Given a prize with `prize_type = 'completion'` and `completion_period = 'custom'`  
  - When `completion_custom_days` is missing or ≤ 0  
  - Then creation/update should be rejected by both the UI and DB constraint.

- **Parent PIN protection**
  - When entering an incorrect parent PIN  
  - Then access to parent-only sections (e.g., household settings, prize management) remains blocked, with clear error messaging and no state leaks.

If you’d like, I can also share a separate document or repo with formal test cases / checklists built from this app.

---

## Running the App Locally

Prerequisites:

- Node.js 18+  
- Expo CLI: `npm install -g @expo/cli`  
- Supabase project (free tier is fine)

Install and run:

```bash
npm install

# Start dev server
npx expo start