import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore, useUserStore } from './store';
import type {
  Chore,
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
        .from('household_members')
        .select(`
          *,
          households (*)
        `)
        .eq('user_id', userId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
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
      
      // Add creator as admin
      const { data: member, error: memberError } = await supabase
        .from('household_members')
        .insert({
          household_id: household.id,
          user_id: userId,
          display_name: displayName,
          role: 'admin',
        })
        .select()
        .single();
      
      if (memberError) throw memberError;
      
      return { household, member };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-households'] });
    },
  });
};

export const useJoinHousehold = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuthStore();
  
  return useMutation({
    mutationFn: async ({ inviteCode, displayName }: { inviteCode: string; displayName: string }) => {
      if (!userId) throw new Error('Not authenticated');
      
      // Find household by invite code
      const { data: household, error: householdError } = await supabase
        .from('households')
        .select('*')
        .eq('invite_code', inviteCode.toUpperCase())
        .single();
      
      if (householdError) throw new Error('Invalid invite code');
      
      // Join as kid by default
      const { data: member, error: memberError } = await supabase
        .from('household_members')
        .insert({
          household_id: household.id,
          user_id: userId,
          display_name: displayName,
          role: 'kid',
        })
        .select()
        .single();
      
      if (memberError) throw memberError;
      
      return { household, member };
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
      
      const { data, error } = await supabase
        .from('chore_instances')
        .select(`
          *,
          chores (title, description, point_value)
        `)
        .eq('assigned_to', profileId)
        .gte('due_date', new Date().toISOString().split('T')[0])
        .order('due_date');
      
      if (error) throw error;
      return data;
    },
    enabled: !!profileId,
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
          chores (title, description, point_value, chore_type),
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

export const useCompleteChore = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuthStore();
  const { activeProfile } = useUserStore();
  
  return useMutation({
    mutationFn: async ({
      instanceId,
      notes,
      photo_url,
    }: {
      instanceId: string;
      notes?: string;
      photo_url?: string;
    }) => {
      if (!userId || !activeProfile?.id) throw new Error('Not authenticated or no active profile');
      
      // Get the chore instance details
      const { data: instance, error: instanceError } = await supabase
        .from('chore_instances')
        .select(`*, chores(point_value)`)
        .eq('id', instanceId)
        .single();
      
      if (instanceError) throw instanceError;
      
      // Update the chore instance status and completion details
      const { error: updateError } = await supabase
        .from('chore_instances')
        .update({ 
          status: 'completed',
          completed_at: new Date().toISOString(),
          completed_by: activeProfile.id,
          points_awarded: instance.chores?.point_value || 0,
          notes,
          photo_url,
        })
        .eq('id', instanceId);
      
      if (updateError) throw updateError;
      
      // Add XP transaction
      const { error: xpError } = await supabase
        .from('xp_transactions')
        .insert({
          user_id: userId,
          xp_amount: 10,
          reason: 'chore_completion',
        });
      
      if (xpError) throw xpError;
      
      // Add point transaction if chore has points
      if (instance.chores?.point_value > 0) {
        const { error: pointError } = await supabase
          .from('point_transactions')
          .insert({
            user_id: userId,
            points_amount: instance.chores.point_value,
            reason: 'chore_completion',
          });
        
        if (pointError) throw pointError;
      }
      
      return { instance, points_awarded: instance.chores?.point_value || 0 };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-chore-instances'] });
      queryClient.invalidateQueries({ queryKey: ['household-chore-instances'] });
      queryClient.invalidateQueries({ queryKey: ['user-xp'] });
      queryClient.invalidateQueries({ queryKey: ['user-points'] });
    },
  });
};

// XP and Points hooks
export const useUserXP = (userId?: string) => {
  return useQuery({
    queryKey: ['user-xp', userId],
    queryFn: async () => {
      if (!userId) return 0;
      
      const { data, error } = await supabase
        .rpc('get_user_total_xp', { user_uuid: userId });
      
      if (error) {
        // Fallback to manual calculation if function doesn't exist
        const { data: transactions, error: txError } = await supabase
          .from('xp_transactions')
          .select('xp_amount')
          .eq('user_id', userId);
        
        if (txError) throw txError;
        return transactions.reduce((sum, tx) => sum + tx.xp_amount, 0);
      }
      
      return data || 0;
    },
    enabled: !!userId,
  });
};

export const useUserPoints = (userId?: string) => {
  return useQuery({
    queryKey: ['user-points', userId],
    queryFn: async () => {
      if (!userId) return 0;
      
      const { data, error } = await supabase
        .rpc('get_user_available_points', { user_uuid: userId });
      
      if (error) {
        // Fallback to manual calculation
        const { data: transactions, error: txError } = await supabase
          .from('point_transactions')
          .select('points_amount')
          .eq('user_id', userId);
        
        if (txError) throw txError;
        return transactions.reduce((sum, tx) => sum + tx.points_amount, 0);
      }
      
      return data || 0;
    },
    enabled: !!userId,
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
        .eq('user_id', userId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
};
