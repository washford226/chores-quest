import { Theme, getDefaultTheme, getThemeById } from '@/constants/Themes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { ReactNode, createContext, useContext, useEffect, useState } from 'react';

interface ThemeContextType {
  currentTheme: Theme;
  setTheme: (themeId: string) => Promise<void>;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@chores_quest_theme';

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState<Theme>(getDefaultTheme());
  const [isLoading, setIsLoading] = useState(true);

  // Load saved theme on app start
  useEffect(() => {
    loadSavedTheme();
  }, []);

  const loadSavedTheme = async () => {
    try {
      const savedThemeId = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedThemeId) {
        const theme = getThemeById(savedThemeId);
        if (theme) {
          setCurrentTheme(theme);
        }
      }
    } catch (error) {
      console.error('Error loading saved theme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setTheme = async (themeId: string): Promise<void> => {
    try {
      const theme = getThemeById(themeId);
      if (theme) {
        setCurrentTheme(theme);
        await AsyncStorage.setItem(THEME_STORAGE_KEY, themeId);
      } else {
        throw new Error(`Theme with id "${themeId}" not found`);
      }
    } catch (error) {
      console.error('Error setting theme:', error);
      throw error;
    }
  };

  const value: ThemeContextType = {
    currentTheme,
    setTheme,
    isLoading,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Enhanced hook for getting specific theme colors
export const useThemeColor = (colorName: keyof Theme['colors']): string => {
  const { currentTheme } = useTheme();
  return currentTheme.colors[colorName];
};

// Hook for getting multiple theme colors at once
export const useThemeColors = <T extends Record<string, keyof Theme['colors']>>(
  colorMap: T
): Record<keyof T, string> => {
  const { currentTheme } = useTheme();
  const result = {} as Record<keyof T, string>;
  
  for (const [key, colorName] of Object.entries(colorMap)) {
    result[key as keyof T] = currentTheme.colors[colorName];
  }
  
  return result;
};