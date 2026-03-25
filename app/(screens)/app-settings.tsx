import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useThemeColor } from '@/contexts/ThemeContext';

export default function AppSettingsScreen() {
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const backgroundCard = useThemeColor('backgroundCard');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const borderColor = useThemeColor('border');

  const settingsOptions = [
    {
      id: 'achievements',
      title: '🏆 Achievements',
      subtitle: 'View your unlocked achievements and progress',
      onPress: () => router.push('/(screens)/achievements' as any),
    },
    {
      id: 'notifications',
      title: '🔔 Notifications',
      subtitle: 'Manage quest reminders and alerts',
      onPress: () => {
        // TODO: Add notifications settings
        console.log('Notifications settings coming soon!');
      },
    },
    {
      id: 'about',
      title: 'ℹ️ About',
      subtitle: 'App version and information',
      onPress: () => {
        // TODO: Add about screen
        console.log('About screen coming soon!');
      },
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor }}>
      <ThemedView style={{ flex: 1 }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: borderColor,
        }}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              padding: 8,
              marginRight: 8,
            }}
          >
            <Ionicons name="arrow-back" size={24} color={primaryColor} />
          </TouchableOpacity>
          <ThemedText style={{
            fontSize: 20,
            fontWeight: '600',
            color: textColor,
          }}>
            App Settings
          </ThemedText>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          <View style={{ gap: 12 }}>
            {settingsOptions.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={{
                  backgroundColor: backgroundCard,
                  borderRadius: 16,
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2,
                }}
                onPress={option.onPress}
              >
                <View style={{ flex: 1 }}>
                  <ThemedText style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: textColor,
                    marginBottom: 4,
                  }}>
                    {option.title}
                  </ThemedText>
                  <ThemedText style={{
                    fontSize: 14,
                    color: textSecondary,
                  }}>
                    {option.subtitle}
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={20} color={primaryColor} />
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}