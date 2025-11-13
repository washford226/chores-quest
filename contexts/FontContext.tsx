/**
 * ChoresQuest Font Context
 * Manages font selection and provides font configuration throughout the app
 */

import { FontConfig, availableFonts, defaultFont, getFontById } from '@/constants/Fonts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

interface FontContextValue {
  currentFont: FontConfig;
  setFont: (fontId: string) => void;
  isLoading: boolean;
  availableFonts: FontConfig[];
}

const FontContext = createContext<FontContextValue | undefined>(undefined);

export const useFontContext = (): FontContextValue => {
  const context = useContext(FontContext);
  if (!context) {
    throw new Error('useFontContext must be used within a FontProvider');
  }
  return context;
};

interface FontProviderProps {
  children: React.ReactNode;
}

export const FontProvider: React.FC<FontProviderProps> = ({ children }) => {
  const [currentFont, setCurrentFont] = useState<FontConfig>(defaultFont);
  const [isLoading, setIsLoading] = useState(true);

  // Load saved font from storage on mount
  useEffect(() => {
    loadSavedFont();
  }, []);

  const loadSavedFont = async () => {
    try {
      const savedFontId = await AsyncStorage.getItem('selectedFont');
      if (savedFontId) {
        const font = getFontById(savedFontId);
        setCurrentFont(font);
      }
    } catch (error) {
      console.error('Error loading saved font:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setFont = async (fontId: string) => {
    try {
      const font = getFontById(fontId);
      setCurrentFont(font);
      await AsyncStorage.setItem('selectedFont', fontId);
    } catch (error) {
      console.error('Error saving font:', error);
    }
  };

  const value: FontContextValue = {
    currentFont,
    setFont,
    isLoading,
    availableFonts,
  };

  return (
    <FontContext.Provider value={value}>
      {children}
    </FontContext.Provider>
  );
};