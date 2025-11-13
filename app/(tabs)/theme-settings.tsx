import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedBackground } from '@/components/ThemedBackground';
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { ThemePicker } from '@/components/ThemePicker';
import { useTheme, useThemeColor } from '@/contexts/ThemeContext';

export default function ThemeSettings() {
  const { currentTheme } = useTheme();
  const primaryColor = useThemeColor('primary');
  const cardBackgroundColor = useThemeColor('backgroundCard');
  const xpGoldColor = useThemeColor('xpGold');
  const successColor = useThemeColor('success');

  const handleBack = () => {
    router.push('/(tabs)/profile' as any);
  };

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={[styles.container, { backgroundColor: useThemeColor('background') }]} edges={['left', 'right', 'bottom']}>
        {/* Custom Back Button */}
        <View style={styles.topSection}>
          <TouchableOpacity onPress={handleBack} style={[styles.backButton, { backgroundColor: cardBackgroundColor }]}>
            <Ionicons name="chevron-back" size={24} color={primaryColor} />
          </TouchableOpacity>
          <ThemedText style={[styles.title, { color: useThemeColor('text') }]}>
            🎨 Theme Settings
          </ThemedText>
        </View>

        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Current Theme Section */}
          <View style={styles.section} className="px-4 mb-8 mt-6">
            <ThemedText type="subtitle" style={styles.sectionTitle} className="text-xl font-bold mb-4">
              ✨ Current Theme
            </ThemedText>
            <ThemedView style={[styles.currentThemeCard, { backgroundColor: cardBackgroundColor }]} className="bg-card rounded-2xl p-6 shadow-lg">
              <View style={styles.currentThemeInfo} className="flex-1">
                <View className="flex-row items-center justify-between mb-3">
                  <ThemedText type="defaultSemiBold" style={styles.currentThemeName} className="text-xl font-bold">
                    {currentTheme.name}
                  </ThemedText>
                  <View className="bg-green-100 px-3 py-1 rounded-full">
                    <ThemedText className="text-green-700 text-sm font-medium">Active</ThemedText>
                  </View>
                </View>
                <ThemedText type="muted" style={styles.currentThemeDescription} className="text-base mb-4 opacity-70">
                  {currentTheme.description || `${currentTheme.category} theme`}
                </ThemedText>
                <View className="mb-4">
                  <ThemedText type="muted" className="text-sm font-medium mb-2 opacity-80">Color Palette</ThemedText>
                  <View style={styles.colorPreview} className="flex-row items-center">
                    <View style={[styles.colorSwatch, { backgroundColor: primaryColor }]} className="w-8 h-8 rounded-full mr-3 border-2 border-white shadow-sm" />
                    <View style={[styles.colorSwatch, { backgroundColor: xpGoldColor }]} className="w-8 h-8 rounded-full mr-3 border-2 border-white shadow-sm" />
                    <View style={[styles.colorSwatch, { backgroundColor: successColor }]} className="w-8 h-8 rounded-full mr-3 border-2 border-white shadow-sm" />
                    <ThemedText type="muted" className="text-sm opacity-60 ml-2">+ more colors</ThemedText>
                  </View>
                </View>
              </View>
            </ThemedView>
          </View>

          {/* Theme Selection Section */}
          <View style={styles.section} className="px-4 mb-8">
            <ThemedText type="subtitle" style={styles.sectionTitle} className="text-xl font-bold mb-4">
              🎯 Available Themes
            </ThemedText>
            
            {/* Helpful tip */}
            <View className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
              <View className="flex-row items-center mb-2">
                <ThemedText className="text-blue-600 text-base font-semibold">💡 Pro Tip</ThemedText>
              </View>
              <ThemedText className="text-blue-700 text-sm leading-5">
                Themes affect colors, backgrounds, and visual atmosphere throughout the app. Try different themes to find your perfect adventure style!
              </ThemedText>
            </View>
            
            <View className="bg-card rounded-2xl shadow-sm overflow-hidden">
              <ThemePicker />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 30,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    flex: 1,
    lineHeight: 36,
    includeFontPadding: false,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 32,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 18,
    fontWeight: '600',
  },
  currentThemeCard: {
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  currentThemeInfo: {
    flex: 1,
  },
  currentThemeName: {
    fontSize: 16,
    marginBottom: 4,
  },
  currentThemeDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  colorPreview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  premiumIcon: {
    marginLeft: 4,
  },
});