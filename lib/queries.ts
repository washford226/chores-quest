import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from './store';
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
  const { userId } = useAuthStore();
  
  return useMutation({
    mutationFn: async (chore: Omit<Chore, 'id' | 'created_at' | 'created_by'>) => {
      const { data, error } = await supabase
        .from('chores')
        .insert({
          ...chore,
          created_by: userId,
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

// Chore instance hooks
export const useMyChoreInstances = (userId?: string) => {
  return useQuery({
    queryKey: ['my-chore-instances', userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from('chore_instances')
        .select(`
          *,
          chores (title, description, point_value)
        `)
        .eq('assigned_to', userId)
        .gte('due_date', new Date().toISOString().split('T')[0])
        .order('due_date');
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
};

export const useCompleteChore = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuthStore();
  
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
      if (!userId) throw new Error('Not authenticated');
      
      // Get the chore instance details
      const { data: instance, error: instanceError } = await supabase
        .from('chore_instances')
        .select(`*, chores(point_value)`)
        .eq('id', instanceId)
        .single();
      
      if (instanceError) throw instanceError;
      
      // Create completion record
      const { data: completion, error: completionError } = await supabase
        .from('chore_completions')
        .insert({
          instance_id: instanceId,
          completed_by: userId,
          xp_awarded: 10, // Fixed XP per chore
          points_awarded: instance.chores?.point_value || 0,
        })
        .select()
        .single();
      
      if (completionError) throw completionError;
      
      // Update instance status
      const { error: updateError } = await supabase
        .from('chore_instances')
        .update({ 
          status: 'submitted',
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
          completion_id: completion.id,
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
            completion_id: completion.id,
            points_amount: instance.chores.point_value,
            reason: 'chore_completion',
          });
        
        if (pointError) throw pointError;
      }
      
      return completion;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-chore-instances'] });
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
