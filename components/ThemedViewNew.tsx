import { useTheme, useThemeColor } from '@/contexts/ThemeContext';
import { useThemeColor as useLegacyThemeColor } from '@/hooks/useThemeColor';
import React from 'react';
import { ImageBackground, View, type ViewProps } from 'react-native';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  // New theming props
  themeColor?: 'background' | 'backgroundSecondary' | 'backgroundCard';
  useNewTheme?: boolean;
  showBackgroundImage?: boolean;
};

export function ThemedView({ 
  style, 
  lightColor, 
  darkColor, 
  themeColor = 'background',
  useNewTheme = true,
  showBackgroundImage = false,
  ...otherProps 
}: ThemedViewProps) {
  const { currentTheme } = useTheme();
  
  let backgroundColor: string;

  if (useNewTheme) {
    backgroundColor = useThemeColor(themeColor);
  } else {
    backgroundColor = useLegacyThemeColor(
      { light: lightColor, dark: darkColor }, 
      'background'
    );
  }

  // If theme has background image and showBackgroundImage is true, use ImageBackground
  if (useNewTheme && showBackgroundImage && currentTheme.backgroundImage) {
    return (
      <ImageBackground
        source={currentTheme.backgroundImage}
        style={[{ backgroundColor }, style]}
        imageStyle={{ opacity: 0.3 }}
        {...otherProps}
      />
    );
  }

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}

export default ThemedView;