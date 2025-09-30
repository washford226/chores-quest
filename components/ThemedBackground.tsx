import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
    ImageBackground,
    Platform,
    StatusBar,
    StyleSheet,
    View,
    type ViewProps
} from 'react-native';

interface ThemedBackgroundProps extends ViewProps {
  children: React.ReactNode;
  overlay?: boolean;
  overlayOpacity?: number;
  statusBarStyle?: 'light-content' | 'dark-content' | 'default';
}

export const ThemedBackground: React.FC<ThemedBackgroundProps> = ({
  children,
  style,
  overlay = true,
  overlayOpacity = 0.1,
  statusBarStyle,
  ...props
}) => {
  const { currentTheme } = useTheme();

  // Determine status bar style based on theme category
  const determinedStatusBarStyle = statusBarStyle || 
    (currentTheme.category === 'dark' ? 'light-content' : 'dark-content');

  const overlayColors = currentTheme.category === 'dark' 
    ? [`rgba(0,0,0,${overlayOpacity})`, `rgba(0,0,0,${overlayOpacity * 1.5})`] as const
    : [`rgba(255,255,255,${overlayOpacity})`, `rgba(255,255,255,${overlayOpacity * 1.5})`] as const;

  if (currentTheme.backgroundImage) {
    return (
      <ImageBackground
        key={`theme-bg-${currentTheme.id}`} // Force re-render on theme change
        source={currentTheme.backgroundImage}
        style={[styles.container, style]}
        resizeMode="cover"
        {...props}
      >
        <StatusBar 
          barStyle={determinedStatusBarStyle}
          backgroundColor="transparent"
          translucent={Platform.OS === 'android'}
        />
        {overlay && (
          <LinearGradient
            colors={overlayColors}
            style={StyleSheet.absoluteFillObject}
          />
        )}
        <View style={[styles.content, { backgroundColor: 'transparent' }]}>
          {children}
        </View>
      </ImageBackground>
    );
  }

  return (
    <View 
      key={`theme-solid-${currentTheme.id}`} // Force re-render on theme change
      style={[
        styles.container, 
        { backgroundColor: currentTheme.colors.background }, 
        style
      ]}
      {...props}
    >
      <StatusBar 
        barStyle={determinedStatusBarStyle}
        backgroundColor={currentTheme.colors.background}
        translucent={false}
      />
      <View style={[styles.content, { backgroundColor: 'transparent' }]}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});

export default ThemedBackground;