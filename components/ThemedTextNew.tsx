import { getFontFamily } from '@/constants/Fonts';
import { useFontContext } from '@/contexts/FontContext';
import { useThemeColor } from '@/contexts/ThemeContext';
import { useThemeColor as useLegacyThemeColor } from '@/hooks/useThemeColor';
import React from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link' | 'secondary' | 'muted';
  // New theming props
  themeColor?: 'text' | 'textSecondary' | 'textMuted' | 'primary' | 'accent' | 'success' | 'warning' | 'error';
  useNewTheme?: boolean;
  // Font props
  fontWeight?: 'regular' | 'medium' | 'semiBold' | 'bold';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  themeColor,
  useNewTheme = true,
  fontWeight,
  ...rest
}: ThemedTextProps) {
  const { currentFont } = useFontContext();
  let color: string;

  if (useNewTheme && themeColor) {
    // Use new theme system
    color = useThemeColor(themeColor);
  } else if (useNewTheme) {
    // Use new theme system with automatic color based on type
    const colorMap = {
      default: 'text',
      title: 'text', 
      defaultSemiBold: 'text',
      subtitle: 'textSecondary',
      link: 'primary',
      secondary: 'textSecondary',
      muted: 'textMuted',
    } as const;
    color = useThemeColor(colorMap[type] || 'text');
  } else {
    // Use legacy theme system
    color = useLegacyThemeColor({ light: lightColor, dark: darkColor }, 'text');
  }

  // Determine font weight based on type or explicit prop
  const determineFontWeight = () => {
    if (fontWeight) return fontWeight;
    
    switch (type) {
      case 'title':
        return 'bold';
      case 'defaultSemiBold':
        return 'semiBold';
      default:
        return 'regular';
    }
  };

  const selectedFontWeight = determineFontWeight();
  const fontFamily = getFontFamily(currentFont.id, selectedFontWeight);

  return (
    <Text
      style={[
        { 
          color,
          fontFamily: currentFont.id !== 'system' ? fontFamily : undefined,
        },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'secondary' ? styles.secondary : undefined,
        type === 'muted' ? styles.muted : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  secondary: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
    textDecorationLine: 'underline',
  },
});

export default ThemedText;