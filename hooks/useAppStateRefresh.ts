/**
 * Hook to handle app state changes and refresh critical data
 * when the app comes back to the foreground
 */

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export const useAppStateRefresh = () => {
  const queryClient = useQueryClient();
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      // If app is coming to foreground from background
      if (appState.current === 'background' && nextAppState === 'active') {
        console.log('App came to foreground - refreshing critical data');
        
        // Refresh critical queries that should be fresh
        queryClient.invalidateQueries({ 
          queryKey: ['user-unlocks'],
          exact: false, // Invalidate all user-unlocks queries regardless of userId
        });
        
        queryClient.invalidateQueries({ 
          queryKey: ['user-achievements'],
          exact: false,
        });
        
        queryClient.invalidateQueries({ 
          queryKey: ['achievement-progress'],
          exact: false,
        });
        
        // Also refresh household profiles to get latest XP
        queryClient.invalidateQueries({ 
          queryKey: ['household-profiles'],
          exact: false,
        });
      }
      
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => subscription?.remove();
  }, [queryClient]);
};