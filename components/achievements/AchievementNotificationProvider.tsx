import type { AchievementUnlock } from '@/lib/achievements/types';
import { useQueryClient } from '@tanstack/react-query';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AchievementUnlockModal } from './AchievementUnlockModal';

interface AchievementNotificationContextType {
  showUnlocks: (unlocks: AchievementUnlock[]) => void;
  clearNotifications: () => void;
  isVisible: boolean;
}

const AchievementNotificationContext = createContext<AchievementNotificationContextType | null>(null);

interface AchievementNotificationProviderProps {
  children: React.ReactNode;
}

export const AchievementNotificationProvider: React.FC<AchievementNotificationProviderProps> = ({
  children
}) => {
  const [unlocks, setUnlocks] = useState<AchievementUnlock[]>([]);
  const [isVisible, setIsVisible] = useState(false);
  const queryClient = useQueryClient();
  
  const showUnlocks = useCallback((newUnlocks: AchievementUnlock[]) => {
    if (newUnlocks.length > 0) {
      setUnlocks(prev => [...prev, ...newUnlocks]);
      setIsVisible(true);
    }
  }, []);
  
  const clearNotifications = useCallback(() => {
    setUnlocks([]);
    setIsVisible(false);
  }, []);
  
  const handleClose = useCallback(() => {
    setIsVisible(false);
    // Clear after animation completes
    setTimeout(() => {
      setUnlocks([]);
    }, 300);
  }, []);
  
  const handleMarkNotified = useCallback(async (achievementId: string) => {
    // Invalidate queries to refresh achievement state
    queryClient.invalidateQueries({ queryKey: ['achievements'] });
    queryClient.invalidateQueries({ queryKey: ['user_achievements'] });
    queryClient.invalidateQueries({ queryKey: ['achievement_stats'] });
  }, [queryClient]);
  
  // Auto-show when unlocks are added
  useEffect(() => {
    if (unlocks.length > 0 && !isVisible) {
      setIsVisible(true);
    }
  }, [unlocks.length, isVisible]);
  
  const contextValue: AchievementNotificationContextType = {
    showUnlocks,
    clearNotifications,
    isVisible
  };
  
  return (
    <AchievementNotificationContext.Provider value={contextValue}>
      {children}
      <AchievementUnlockModal
        unlocks={unlocks}
        visible={isVisible}
        onClose={handleClose}
        onMarkNotified={handleMarkNotified}
      />
    </AchievementNotificationContext.Provider>
  );
};

export const useAchievementNotifications = (): AchievementNotificationContextType => {
  const context = useContext(AchievementNotificationContext);
  if (!context) {
    throw new Error('useAchievementNotifications must be used within an AchievementNotificationProvider');
  }
  return context;
};