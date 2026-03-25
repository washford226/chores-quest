import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AchievementEngine } from './achievements/engine';
import type { AchievementCheck } from './achievements/types';
import { calculateXPProgress, useAuthStore, useUserStore } from './store';
import type {
  Chore,
  Prize,
  PrizeProgress,
  PrizeRedemption,
  Profile,
  Unlockable
} from './supabase';
import { supabase } from './supabase';

// Household hooks
export const useUserHouseholds = () => {
  const { userId } = useAuthStore();
  
  return useQuery({
    queryKey: ['user-households', userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          households (*)
        `)
        .eq('auth_user_id', userId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
};

export const useHouseholdProfiles = (householdId?: string) => {
  return useQuery({
    queryKey: ['household-profiles', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as Profile[];
    },
    enabled: !!householdId,
    staleTime: 1000 * 60, // 1 minute - profiles change when XP is gained
    refetchInterval: 1000 * 60 * 3, // Auto-refresh every 3 minutes to show XP updates
  });
};

export const useCreateHousehold = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuthStore();
  
  return useMutation({
    mutationFn: async ({ name, displayName }: { name: string; displayName: string }) => {
      if (!userId) throw new Error('Not authenticated');
      
      // Create household
      const { data: household, error: householdError } = await supabase
        .from('households')
        .insert({
          name,
          created_by: userId,
        })
        .select()
        .single();
      
      if (householdError) throw householdError;
      
      // Create creator profile as admin
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          household_id: household.id,
          auth_user_id: userId,
          display_name: displayName,
          profile_type: 'parent',
          role: 'admin',
          avatar_id: 'warrior_male',
          total_xp: 0,
        })
        .select()
        .single();
      
      if (profileError) throw profileError;
      
      return { household, profile };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-households'] });
    },
  });
};

// Chore hooks
export const useHouseholdChores = (householdId?: string) => {
  return useQuery({
    queryKey: ['household-chores', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      
      const { data, error } = await supabase
        .from('chores')
        .select('*')
        .eq('household_id', householdId)
        .eq('active', true)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Chore[];
    },
    enabled: !!householdId,
  });
};

export const useCreateChore = () => {
  const queryClient = useQueryClient();
  const { activeProfile } = useUserStore();
  
  return useMutation({
    mutationFn: async (chore: Omit<Chore, 'id' | 'created_at' | 'created_by'>) => {
      if (!activeProfile) throw new Error('No active profile selected');
      
      const { data, error } = await supabase
        .from('chores')
        .insert({
          ...chore,
          created_by: activeProfile.id,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as Chore;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['household-chores', data.household_id] });
    },
  });
};

export const useDeleteChore = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ choreId, householdId }: { choreId: string; householdId: string }) => {
      const { error } = await supabase
        .from('chores')
        .delete()
        .eq('id', choreId);
      
      if (error) throw error;
      return { choreId, householdId };
    },
    onSuccess: (data) => {
      // Invalidate household chores to refresh the list
      queryClient.invalidateQueries({ queryKey: ['household-chores', data.householdId] });
    },
  });
};

// Chore instance hooks
export const useMyChoreInstances = (profileId?: string) => {
  return useQuery({
    queryKey: ['my-chore-instances', profileId],
    queryFn: async () => {
      if (!profileId) return [];
      
      // Use local date instead of UTC date for filtering
      const today = new Date();
      const todayString = today.getFullYear() + '-' + 
        String(today.getMonth() + 1).padStart(2, '0') + '-' + 
        String(today.getDate()).padStart(2, '0');
      
      const { data, error } = await supabase
        .from('chore_instances')
        .select(`
          *,
          chores (title, description, point_value, assignment_strategy, chore_type, difficulty)
        `)
        .eq('assigned_to', profileId)
        .gte('due_date', todayString)
        .order('due_date');
      
      if (error) throw error;
      return data;
    },
    enabled: !!profileId,
    staleTime: 1000 * 30, // 30 seconds - chores should update quickly
    refetchInterval: 1000 * 60 * 2, // Auto-refresh every 2 minutes
  });
};

export const useHouseholdChoreInstances = (householdId?: string, date?: string) => {
  return useQuery({
    queryKey: ['household-chore-instances', householdId, date],
    queryFn: async () => {
      if (!householdId) return [];
      
      const targetDate = date || new Date().toISOString().split('T')[0];
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      const { data, error } = await supabase
        .from('chore_instances')
        .select(`
          *,
          chores (title, description, point_value, chore_type, assignment_strategy),
          assigned_to_profile:profiles!assigned_to (id, display_name),
          completed_by_profile:profiles!completed_by (id, display_name)
        `)
        .eq('household_id', householdId)
        .gte('due_date', targetDate)
        .lt('due_date', nextDay.toISOString().split('T')[0])
        .order('due_date')
        .order('status', { ascending: false }); // Show pending first
      
      if (error) throw error;
      return data;
    },
    enabled: !!householdId,
  });
};

export const useHouseholdWeeklyChoreInstances = (householdId?: string, startDate?: string, endDate?: string) => {
  return useQuery({
    queryKey: ['household-weekly-chore-instances', householdId, startDate, endDate],
    queryFn: async () => {
      if (!householdId || !startDate || !endDate) return [];
      
      const { data, error } = await supabase
        .from('chore_instances')
        .select(`
          *,
          chores (title, description, point_value, chore_type),
          assigned_to_profile:profiles!assigned_to (id, display_name),
          completed_by_profile:profiles!completed_by (id, display_name)
        `)
        .eq('household_id', householdId)
        .gte('due_date', startDate)
        .lte('due_date', endDate + 'T23:59:59.999Z') // Include the full end date
        .order('due_date')
        .order('status', { ascending: false }); // Show pending first
      
      if (error) throw error;
      return data;
    },
    enabled: !!householdId && !!startDate && !!endDate,
  });
};

// Helper function to get current week identifier in ISO format (YYYY-WNN)
export const getCurrentWeekIdentifier = () => {
  const now = new Date();
  
  // Calculate ISO week number
  const target = new Date(now.valueOf());
  const dayNumber = (now.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNumber + 3);
  const firstThursday = target.getTime();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
  }
  const weekNumber = 1 + Math.ceil((firstThursday - target.getTime()) / 604800000);
  const year = now.getFullYear();
  const weekId = `${year}-W${weekNumber.toString().padStart(2, '0')}`;
  
  return weekId;
};

export const useCurrentWeekChoreInstances = (householdId?: string) => {
  const currentWeekId = getCurrentWeekIdentifier();
  
  return useQuery({
    queryKey: ['current-week-chore-instances', householdId, currentWeekId],
    queryFn: async () => {
      if (!householdId) {
        return [];
      }
      
      const { data, error } = await supabase
        .from('chore_instances')
        .select(`
          *,
          chores (title, description, point_value, chore_type, assignment_strategy),
          assigned_to_profile:profiles!assigned_to (id, display_name),
          completed_by_profile:profiles!completed_by (id, display_name)
        `)
        .eq('household_id', householdId)
        .eq('week_identifier', currentWeekId)
        .order('due_date')
        .order('status', { ascending: false }); // Show pending first
      
      if (error) {
        console.error('Error querying chore instances:', error);
        throw error;
      }
      return data;
    },
    enabled: !!householdId,
  });
};

// New query to get ALL chore instances for the current week (both daily and weekly)
export const useCurrentWeekAllChoreInstances = (householdId?: string) => {
  const currentWeekId = getCurrentWeekIdentifier();
  
  return useQuery({
    queryKey: ['current-week-all-chore-instances', householdId, currentWeekId],
    queryFn: async () => {
      if (!householdId) {
        return [];
      }
      
      // Calculate the date range for the current week (Monday to Sunday)
      const now = new Date();
      const dayNumber = (now.getDay() + 6) % 7; // Monday = 0, Sunday = 6
      const monday = new Date(now);
      monday.setDate(now.getDate() - dayNumber);
      monday.setHours(0, 0, 0, 0);
      
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);
      
      
      // Get weekly chores by week_identifier and daily chores by due_date range
      const { data, error } = await supabase
        .from('chore_instances')
        .select(`
          *,
          chores (title, description, point_value, chore_type, assignment_strategy),
          assigned_to_profile:profiles!assigned_to (id, display_name),
          completed_by_profile:profiles!completed_by (id, display_name)
        `)
        .eq('household_id', householdId)
        .or(`week_identifier.eq.${currentWeekId},and(due_date.gte.${monday.toISOString()},due_date.lte.${sunday.toISOString()})`)
        .order('due_date')
        .order('status', { ascending: false }); // Show pending first
      
      if (error) {
        console.error('Error querying all chore instances:', error);
        throw error;
      }
      return data;
    },
    enabled: !!householdId,
  });
};

// Helper function to award points to applicable prizes
const awardPointsToPrizes = async (profileId: string, householdId: string, points: number) => {
  try {
    // Get all active prizes for this household
    const { data: prizes, error: prizesError } = await supabase
      .from('prizes')
      .select('*')
      .eq('household_id', householdId)
      .eq('active', true);
    
    if (prizesError) {
      console.error('Failed to fetch prizes for points award:', prizesError);
      return;
    }

    if (!prizes || prizes.length === 0) return;

    // Award points to applicable prizes
    for (const prize of prizes) {
      if (prize.target_scope === 'individual') {
        // Individual prizes: award to the specific user
        await updateOrCreatePrizeProgress(profileId, prize.id, points);
      } else if (prize.target_scope === 'group') {
        // Group prizes: award to all household members
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id')
          .eq('household_id', householdId);
        
        if (profilesError) {
          console.error('Failed to fetch household profiles:', profilesError);
          continue;
        }

        if (profiles) {
          for (const profile of profiles) {
            await updateOrCreatePrizeProgress(profile.id, prize.id, points);
          }
        }
      }
    }
  } catch (error) {
    console.error('Error awarding points to prizes:', error);
  }
};

// Helper function to update or create prize progress
const updateOrCreatePrizeProgress = async (profileId: string, prizeId: string, pointsToAdd: number) => {
  try {
    const { data: existingProgress, error: fetchError } = await supabase
      .from('prize_progress')
      .select('*')
      .eq('profile_id', profileId)
      .eq('prize_id', prizeId)
      .single();

    let newPointsAccumulated = pointsToAdd;
    
    if (existingProgress) {
      // Update existing record
      newPointsAccumulated = existingProgress.points_accumulated + pointsToAdd;
      
      const { error } = await supabase
        .from('prize_progress')
        .update({
          points_accumulated: newPointsAccumulated,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingProgress.id);
        
      if (error) {
        console.error('Failed to update prize progress:', error);
      }
    } else {
      // Create new record
      const { error } = await supabase
        .from('prize_progress')
        .insert([{
          profile_id: profileId,
          prize_id: prizeId,
          points_accumulated: newPointsAccumulated
        }]);
        
      if (error) {
        console.error('Failed to create prize progress:', error);
      }
    }
  } catch (error) {
    console.error('Error in updateOrCreatePrizeProgress:', error);
  }
};

export const useCompleteChore = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuthStore();
  const { activeProfile, setActiveProfile } = useUserStore();
  
  return useMutation({
    mutationFn: async ({
      instanceId,
    }: {
      instanceId: string;
    }) => {
      if (!userId || !activeProfile?.id) throw new Error('Not authenticated or no active profile');
      
      // Get the chore instance details
      const { data: instance, error: instanceError } = await supabase
        .from('chore_instances')
        .select(`*, chores(point_value, id, title, assignment_strategy, difficulty)`)
        .eq('id', instanceId)
        .single();
      
      if (instanceError) throw instanceError;
      
      const pointsAwarded = instance.chores?.point_value || 0;
      const oldXP = activeProfile.total_xp || 0;
      const oldLevel = calculateXPProgress(oldXP).level;
      
      // Update the chore instance status and completion details
      const { error: updateError } = await supabase
        .from('chore_instances')
        .update({ 
          status: 'completed',
          completed_by: activeProfile.id,
        })
        .eq('id', instanceId);
      
      if (updateError) throw updateError;

      let achievementUnlocks: any[] = [];
      
      // Award XP to the user's profile
      if (pointsAwarded > 0) {
        const newTotalXP = oldXP + pointsAwarded;
        const newLevel = calculateXPProgress(newTotalXP).level;
        
        const { error: profileUpdateError } = await supabase
          .from('profiles')
          .update({ 
            total_xp: newTotalXP
          })
          .eq('id', activeProfile.id);
        
        if (profileUpdateError) {
          console.error('Failed to update profile XP:', profileUpdateError);
          // Don't throw error here to not break chore completion, just log it
        } else {
          // Update the active profile in the user store with new XP
          setActiveProfile({
            ...activeProfile,
            total_xp: newTotalXP
          });
          
          // Award points to applicable prizes
          await awardPointsToPrizes(activeProfile.id, activeProfile.household_id, pointsAwarded);
          
          // Check for achievements - chore completion trigger
          try {
            const choreCheck: AchievementCheck = {
              user_id: activeProfile.id,
              trigger: 'chore_complete',
              context: {
                chore_id: instance.chores?.id,
                chore_points: pointsAwarded,
                chore_type: instance.chores?.title,
                completion_date: new Date().toISOString(),
                old_xp: oldXP,
                new_xp: newTotalXP,
                old_level: oldLevel,
                new_level: newLevel
              }
            };
            
            const choreAchievements = await AchievementEngine.checkAchievements(choreCheck);
            achievementUnlocks.push(...choreAchievements);
            
            // If level increased, also check level-up achievements and rewards
            if (newLevel > oldLevel) {
              const levelCheck: AchievementCheck = {
                user_id: activeProfile.id,
                trigger: 'level_up',
                context: {
                  old_level: oldLevel,
                  new_level: newLevel,
                  old_xp: oldXP,
                  new_xp: newTotalXP
                }
              };
              
              const levelAchievements = await AchievementEngine.checkAchievements(levelCheck);
              achievementUnlocks.push(...levelAchievements);
            }
          } catch (achievementError) {
            console.error('Error checking achievements:', achievementError);
            // Don't throw - achievements are nice-to-have, not critical
          }
        }
      }
      
      return { 
        instance, 
        points_awarded: pointsAwarded,
        achievements_unlocked: achievementUnlocks,
        level_up: calculateXPProgress(oldXP + pointsAwarded).level > oldLevel,
        old_level: oldLevel,
        new_level: calculateXPProgress(oldXP + pointsAwarded).level
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['my-chore-instances'] });
      queryClient.invalidateQueries({ queryKey: ['household-chore-instances'] });
      queryClient.invalidateQueries({ queryKey: ['current-week-chore-instances'] });
      // Invalidate user store to refresh profile data with updated XP
      queryClient.invalidateQueries({ queryKey: ['household-profiles'] });
      
      // Invalidate achievement-related queries if any achievements were unlocked
      if (result.achievements_unlocked.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['user-achievements'] });
        queryClient.invalidateQueries({ queryKey: ['achievement-progress'] });
        queryClient.invalidateQueries({ queryKey: ['achievement-stats'] });
        // IMPORTANT: Invalidate user unlocks so themes/rewards show up immediately
        queryClient.invalidateQueries({ queryKey: ['user-unlocks'] });
        queryClient.invalidateQueries({ queryKey: ['unlockables'] });
      }
    },
  });
};

// Unlockables hooks
export const useUnlockables = () => {
  return useQuery({
    queryKey: ['unlockables'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('unlockables')
        .select('*')
        .order('unlock_level');
      
      if (error) throw error;
      return data as Unlockable[];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes - unlockables don't change often
    gcTime: 1000 * 60 * 30, // Keep in cache for 30 minutes
  });
};

export const useUserUnlocks = (userId?: string) => {
  return useQuery({
    queryKey: ['user-unlocks', userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from('user_unlocks')
        .select(`
          *,
          unlockables (*)
        `)
        .eq('user_id', userId)
        .order('unlocked_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
    staleTime: 1000 * 30, // 30 seconds - themes should update quickly
    refetchInterval: 1000 * 60 * 2, // Auto-refresh every 2 minutes in background
  });
};

// Prizes hooks
export const useHouseholdPrizes = (householdId?: string) => {
  return useQuery({
    queryKey: ['household-prizes', householdId],
    queryFn: async () => {
      if (!householdId) return [];

      const { data, error } = await supabase
        .from('prizes')
        .select('*')
        .eq('household_id', householdId)
        .eq('active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Prize[];
    },
    enabled: !!householdId,
  });
};

export const useCreatePrize = (householdId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (prizeData: Omit<Prize, 'id' | 'created_at' | 'updated_at'>) => {
      if (!householdId) throw new Error('Household ID required');

      const { data, error } = await supabase
        .from('prizes')
        .insert([{ ...prizeData, household_id: householdId }])
        .select()
        .single();

      if (error) throw error;
      return data as Prize;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['household-prizes', householdId] });
    },
  });
};

export const usePrizeProgress = (profileId: string, prizeId: string) => {
  return useQuery({
    queryKey: ['prize-progress', profileId, prizeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prize_progress')
        .select('*')
        .eq('profile_id', profileId)
        .eq('prize_id', prizeId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error; // Ignore "not found" errors
      return data as PrizeProgress | null;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useHouseholdPrizeProgress = (householdId: string) => {
  return useQuery({
    queryKey: ['household-prize-progress', householdId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prize_progress')
        .select(`
          *,
          prize:prizes(*),
          profile:profiles(*)
        `)
        .eq('household_id', householdId);
      
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useHouseholdPrizeProgressSummary = (householdId: string) => {
  return useQuery({
    queryKey: ['household-prize-progress-summary', householdId],
    queryFn: async () => {
      // Get all active prizes and their progress
      const { data: prizes, error: prizesError } = await supabase
        .from('prizes')
        .select('*')
        .eq('household_id', householdId)
        .eq('active', true);
      
      if (prizesError) throw prizesError;

      // Get all progress records for these prizes
      const { data: progress, error: progressError } = await supabase
        .from('prize_progress')
        .select(`
          *,
          profile:profiles(display_name, avatar_id, profile_type)
        `)
        .eq('household_id', householdId);
      
      if (progressError) throw progressError;

      // Get all household members
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', householdId);
      
      if (profilesError) throw profilesError;

      // Combine the data into a summary format
      const summary = prizes.map(prize => {
        const prizeProgress = progress.filter(p => p.prize_id === prize.id);
        
        // For individual prizes, show progress per person
        // For group prizes, show combined progress
        if (prize.target_scope === 'individual') {
          const individualProgress = profiles.map(profile => {
            const userProgress = prizeProgress.find(p => p.profile_id === profile.id);
            return {
              profile,
              points_accumulated: userProgress?.points_accumulated || 0,
              progress_percentage: prize.points_required 
                ? Math.min(100, ((userProgress?.points_accumulated || 0) / prize.points_required) * 100)
                : 0,
              is_completed: userProgress?.is_completed || false,
              completed_at: userProgress?.completed_at
            };
          });
          
          return {
            prize,
            type: 'individual' as const,
            individual_progress: individualProgress
          };
        } else {
          // Group prize - everyone should have same progress
          const groupProgress = prizeProgress[0] || { points_accumulated: 0, is_completed: false };
          return {
            prize,
            type: 'group' as const,
            group_progress: {
              points_accumulated: groupProgress.points_accumulated,
              progress_percentage: prize.points_required 
                ? Math.min(100, (groupProgress.points_accumulated / prize.points_required) * 100)
                : 0,
              is_completed: groupProgress.is_completed,
              completed_at: groupProgress.completed_at
            }
          };
        }
      });

      return summary;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useUpdatePrizeProgress = (householdId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      profileId,
      prizeId,
      pointsToAdd
    }: {
      profileId: string;
      prizeId: string;
      pointsToAdd: number;
    }) => {
      // First, get or create the prize progress record
      const { data: existingProgress, error: fetchError } = await supabase
        .from('prize_progress')
        .select('*')
        .eq('profile_id', profileId)
        .eq('prize_id', prizeId)
        .single();

      let newPointsAccumulated = pointsToAdd;
      
      if (existingProgress) {
        // Update existing record
        newPointsAccumulated = existingProgress.points_accumulated + pointsToAdd;
        
        const { data, error } = await supabase
          .from('prize_progress')
          .update({
            points_accumulated: newPointsAccumulated,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingProgress.id)
          .select()
          .single();
          
        if (error) throw error;
        return data as PrizeProgress;
      } else {
        // Create new record
        const { data, error } = await supabase
          .from('prize_progress')
          .insert([{
            profile_id: profileId,
            prize_id: prizeId,
            points_accumulated: newPointsAccumulated
          }])
          .select()
          .single();
          
        if (error) throw error;
        return data as PrizeProgress;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prize-progress'] });
      queryClient.invalidateQueries({ queryKey: ['household-prize-progress', householdId] });
    },
  });
};

export const useRedeemPrize = (householdId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ prizeId, kidId }: { prizeId: string; kidId: string }) => {
      if (!householdId) throw new Error('Household ID required');

      const { data, error } = await supabase
        .from('prize_redemptions')
        .insert([{
          prize_id: prizeId,
          redeemed_by: kidId,
          household_id: householdId,
          status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;
      return data as PrizeRedemption;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prize-redemptions', householdId] });
      queryClient.invalidateQueries({ queryKey: ['household-profiles', householdId] });
    },
  });
};

export const usePrizeRedemptions = (householdId?: string) => {
  return useQuery({
    queryKey: ['prize-redemptions', householdId],
    queryFn: async () => {
      if (!householdId) return [];

      const { data, error } = await supabase
        .from('prize_redemptions')
        .select(`
          *,
          prize:prizes(*),
          kid:profiles!redeemed_by(*)
        `)
        .eq('household_id', householdId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as (PrizeRedemption & { prize: Prize; kid: Profile })[];
    },
    enabled: !!householdId,
  });
};

export const useApprovePrizeRedemption = (householdId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ redemptionId, approved }: { redemptionId: string; approved: boolean }) => {
      if (!householdId) throw new Error('Household ID required');

      const { data, error } = await supabase
        .from('prize_redemptions')
        .update({
          status: approved ? 'approved' : 'denied',
          approved_at: approved ? new Date().toISOString() : null
        })
        .eq('id', redemptionId)
        .eq('household_id', householdId)
        .select()
        .single();

      if (error) throw error;
      return data as PrizeRedemption;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prize-redemptions', householdId] });
      queryClient.invalidateQueries({ queryKey: ['household-profiles', householdId] });
    },
  });
};

// Household subscription hooks
export const useHouseholdSubscription = (householdId?: string) => {
  return useQuery({
    queryKey: ['household-subscription', householdId],
    queryFn: async () => {
      if (!householdId) return null;

      const { data, error } = await supabase
        .from('households')
        .select('subscription_active, subscription_expires_at')
        .eq('id', householdId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!householdId,
  });
};
