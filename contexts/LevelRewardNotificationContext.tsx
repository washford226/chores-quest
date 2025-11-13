import LevelRewardUnlockModal from '@/components/LevelRewardUnlockModal';
import React, { createContext, ReactNode, useContext, useState } from 'react';
import { LevelReward } from '../constants/LevelRewards';

interface LevelRewardNotificationContextType {
  showLevelRewards: (level: number, rewards: LevelReward[]) => void;
  hideLevelRewards: () => void;
  isVisible: boolean;
}

const LevelRewardNotificationContext = createContext<LevelRewardNotificationContextType | undefined>(undefined);

interface LevelRewardNotificationProviderProps {
  children: ReactNode;
}

export const LevelRewardNotificationProvider: React.FC<LevelRewardNotificationProviderProps> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [currentRewards, setCurrentRewards] = useState<LevelReward[]>([]);

  const showLevelRewards = (level: number, rewards: LevelReward[]) => {
    if (rewards.length === 0) return;
    
    setCurrentLevel(level);
    setCurrentRewards(rewards);
    setIsVisible(true);
    
    console.log(`🎉 Showing level ${level} reward notification with ${rewards.length} rewards`);
  };

  const hideLevelRewards = () => {
    setIsVisible(false);
    // Clear data after animation completes
    setTimeout(() => {
      setCurrentLevel(0);
      setCurrentRewards([]);
    }, 300);
  };

  const contextValue: LevelRewardNotificationContextType = {
    showLevelRewards,
    hideLevelRewards,
    isVisible,
  };

  return (
    <LevelRewardNotificationContext.Provider value={contextValue}>
      {children}
      <LevelRewardUnlockModal
        visible={isVisible}
        level={currentLevel}
        rewards={currentRewards}
        onClose={hideLevelRewards}
      />
    </LevelRewardNotificationContext.Provider>
  );
};

export const useLevelRewardNotification = (): LevelRewardNotificationContextType => {
  const context = useContext(LevelRewardNotificationContext);
  if (context === undefined) {
    throw new Error('useLevelRewardNotification must be used within a LevelRewardNotificationProvider');
  }
  return context;
};

export default LevelRewardNotificationProvider;