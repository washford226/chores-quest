import { useAchievementNotifications } from '@/components/achievements/AchievementNotificationProvider';
import { useAvatarUnlock } from '@/contexts/AvatarUnlockContext';
import { PrizeGainData, usePrizeBanner } from '@/contexts/PrizeBannerContext';
import { useThemeUnlock } from '@/contexts/ThemeUnlockContext';
import { useXPBanner, XPGainData } from '@/contexts/XPBannerContext';
import React, { createContext, ReactNode, useContext, useRef, useState } from 'react';

export interface LevelRewardData {
  rewardType: 'avatar' | 'theme';
  rewardId: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  level: number;
  // Avatar specific
  iconKey?: string;
  // Theme specific
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  previewColors?: string[];
  backgroundImage?: any;
}

export interface AchievementData {
  achievement: any;
  user_achievement: any;
  progress: any;
  is_new: boolean;
}

export interface AnimationSequenceData {
  xpData?: XPGainData;
  levelRewards?: LevelRewardData[];
  prizeData?: PrizeGainData[];
  achievements?: AchievementData[];
}

type AnimationStep = 
  | { type: 'xp'; data: XPGainData }
  | { type: 'levelReward'; data: LevelRewardData }
  | { type: 'prize'; data: PrizeGainData }
  | { type: 'achievements'; data: AchievementData[] };

interface AnimationOrchestratorContextType {
  playAnimationSequence: (data: AnimationSequenceData) => void;
  isPlaying: boolean;
}

const AnimationOrchestratorContext = createContext<AnimationOrchestratorContextType | undefined>(undefined);

interface AnimationOrchestratorProviderProps {
  children: ReactNode;
}

export const AnimationOrchestratorProvider: React.FC<AnimationOrchestratorProviderProps> = ({ children }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const queueRef = useRef<AnimationStep[]>([]);
  const isProcessingRef = useRef(false);
  
  // Get all animation hooks
  const { showXPBanner } = useXPBanner();
  const { showPrizeBanner } = usePrizeBanner();
  const { showAvatarUnlock } = useAvatarUnlock();
  const { showThemeUnlock } = useThemeUnlock();
  const { showUnlocks: showAchievementUnlocks } = useAchievementNotifications();

  const processNextAnimation = () => {
    if (isProcessingRef.current || queueRef.current.length === 0) {
      return;
    }

    isProcessingRef.current = true;
    const step = queueRef.current.shift()!;
    
    console.log('🎬 Processing animation step:', step.type);

    const onComplete = () => {
      console.log('✅ Animation step completed:', step.type);
      isProcessingRef.current = false;
      
      if (queueRef.current.length > 0) {
        // Process next animation after a short delay
        setTimeout(() => processNextAnimation(), 300);
      } else {
        // All animations complete
        setIsPlaying(false);
        console.log('🎬 All animations completed');
      }
    };

    switch (step.type) {
      case 'xp':
        // XP banners typically take 3 seconds
        showXPBanner(step.data);
        setTimeout(onComplete, 3000);
        break;

      case 'levelReward':
        if (step.data.rewardType === 'avatar') {
          showAvatarUnlock({
            id: step.data.rewardId,
            name: step.data.name,
            description: step.data.description,
            rarity: step.data.rarity,
            unlockedAt: new Date().toISOString(),
            iconKey: step.data.iconKey || step.data.rewardId,
          });
        } else if (step.data.rewardType === 'theme') {
          showThemeUnlock({
            id: step.data.rewardId,
            name: step.data.name,
            description: step.data.description,
            rarity: step.data.rarity,
            unlockedAt: new Date().toISOString(),
            primaryColor: step.data.primaryColor || '#4CAF50',
            secondaryColor: step.data.secondaryColor || '#66BB6A',
            accentColor: step.data.accentColor || '#81C784',
            previewColors: step.data.previewColors || [
              step.data.primaryColor || '#4CAF50', 
              step.data.secondaryColor || '#66BB6A', 
              step.data.accentColor || '#81C784', 
              '#A5D6A7'
            ],
            backgroundImage: step.data.backgroundImage
          });
        }
        // Level rewards typically take 4 seconds
        setTimeout(onComplete, 4000);
        break;

      case 'prize':
        showPrizeBanner(step.data);
        // Prize banners typically take 3.5 seconds
        setTimeout(onComplete, 3500);
        break;

      case 'achievements':
        showAchievementUnlocks(step.data);
        // Achievements typically take 4 seconds
        setTimeout(onComplete, 4000);
        break;

      default:
        console.warn('Unknown animation step type:', (step as any).type);
        onComplete();
        break;
    }
  };

  const playAnimationSequence = (data: AnimationSequenceData) => {
    if (isPlaying) {
      console.log('🎬 Animation sequence already playing, skipping new request');
      return;
    }

    // Build the animation queue
    const queue: AnimationStep[] = [];
    
    // 1. Add XP animation if present
    if (data.xpData) {
      queue.push({ type: 'xp', data: data.xpData });
    }
    
    // 2. Add level rewards if present (each as separate step)
    if (data.levelRewards && data.levelRewards.length > 0) {
      data.levelRewards.forEach(reward => {
        queue.push({ type: 'levelReward', data: reward });
      });
    }
    
    // 3. Add prize banners if present (each as separate step)
    if (data.prizeData && data.prizeData.length > 0) {
      data.prizeData.forEach(prize => {
        queue.push({ type: 'prize', data: prize });
      });
    }
    
    // 4. Add achievements if present (all at once)
    if (data.achievements && data.achievements.length > 0) {
      queue.push({ type: 'achievements', data: data.achievements });
    }

    if (queue.length === 0) {
      console.log('🎬 No animations to play');
      return;
    }

    console.log('🎬 Starting animation sequence with', queue.length, 'steps:', queue.map(s => s.type));
    
    queueRef.current = queue;
    setIsPlaying(true);
    isProcessingRef.current = false;
    
    // Start processing the queue
    processNextAnimation();
  };

  const value = {
    playAnimationSequence,
    isPlaying,
  };

  return (
    <AnimationOrchestratorContext.Provider value={value}>
      {children}
    </AnimationOrchestratorContext.Provider>
  );
};

export const useAnimationOrchestrator = (): AnimationOrchestratorContextType => {
  const context = useContext(AnimationOrchestratorContext);
  if (!context) {
    throw new Error('useAnimationOrchestrator must be used within an AnimationOrchestratorProvider');
  }
  return context;
};

// Utility function to get icon based on prize category
export const getPrizeIcon = (category: string): string => {
  switch (category) {
    case 'privilege': return '👑';
    case 'monetary': return '💰';
    case 'activity': return '🎯';
    case 'item': return '🎁';
    default: return '🏆';
  }
};