import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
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
import { useFontContext } from '@/contexts/FontContext';
import { useThemeColor } from '@/contexts/ThemeContext';

export default function FontSettings() {
  const primaryColor = useThemeColor('primary');
  const backgroundColor = useThemeColor('background');
  const textColor = useThemeColor('text');
  const textSecondary = useThemeColor('textSecondary');
  const cardBackgroundColor = useThemeColor('backgroundCard');
  const borderColor = useThemeColor('border');
  const successColor = useThemeColor('success');

  const { availableFonts, currentFont, setFont } = useFontContext();
  const [isChangingFont, setIsChangingFont] = useState(false);

  const handleBack = () => {
    router.push('/(tabs)/profile' as any);
  };

  const handleFontSelect = async (fontId: string) => {
    if (isChangingFont || fontId === currentFont.id) return;
    
    setIsChangingFont(true);
    try {
      await setFont(fontId);
    } catch (error) {
      console.error('Failed to change font:', error);
    } finally {
      setIsChangingFont(false);
    }
  };

  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['left', 'right', 'bottom']}>
        {/* Custom Back Button */}
        <View style={styles.topSection}>
          <TouchableOpacity onPress={handleBack} style={[styles.backButton, { backgroundColor: cardBackgroundColor }]}>
            <Ionicons name="chevron-back" size={24} color={primaryColor} />
          </TouchableOpacity>
          <ThemedText style={[styles.title, { color: textColor }]}>
            ✍️ Font Settings
          </ThemedText>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Current Font Section */}
          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: textColor }]}>
              Current Font
            </ThemedText>
            <ThemedView style={[styles.currentFontCard, { backgroundColor: cardBackgroundColor, borderColor }]}>
              <View style={styles.fontPreview}>
                <ThemedText 
                  style={[
                    styles.fontPreviewLarge, 
                    { 
                      color: textColor,
                      fontFamily: currentFont.id !== 'system' ? currentFont.fontFamily.regular : undefined 
                    }
                  ]}
                >
                  Aa Bb Cc
                </ThemedText>
                <ThemedText 
                  style={[
                    styles.fontPreviewText, 
                    { 
                      color: textSecondary,
                      fontFamily: currentFont.id !== 'system' ? currentFont.fontFamily.regular : undefined 
                    }
                  ]}
                >
                  The quick brown fox jumps over the lazy dog
                </ThemedText>
              </View>
              <View style={styles.fontInfo}>
                <ThemedText style={[styles.fontName, { color: textColor }]}>
                  {currentFont.displayName}
                </ThemedText>
                <View style={[styles.activeBadge, { backgroundColor: successColor }]}>
                  <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                  <ThemedText style={styles.activeBadgeText}>Active</ThemedText>
                </View>
              </View>
            </ThemedView>
          </View>

          {/* Available Fonts Section */}
          <View style={styles.section}>
            <ThemedText style={[styles.sectionTitle, { color: textColor }]}>
              Available Fonts
            </ThemedText>
            <ThemedText style={[styles.sectionDescription, { color: textSecondary }]}>
              Choose a font that makes reading comfortable and enjoyable for your adventure
            </ThemedText>
            
            <View style={styles.fontsGrid}>
              {availableFonts.map((font) => {
                const isSelected = font.id === currentFont.id;
                return (
                  <TouchableOpacity
                    key={font.id}
                    style={[
                      styles.fontCard,
                      { 
                        backgroundColor: cardBackgroundColor,
                        borderColor: isSelected ? primaryColor : borderColor 
                      },
                      isSelected && { borderWidth: 2 }
                    ]}
                    onPress={() => handleFontSelect(font.id)}
                    disabled={isChangingFont}
                  >
                    <View style={styles.fontCardPreview}>
                      <ThemedText 
                        style={[
                          styles.fontCardSample, 
                          { 
                            color: textColor,
                            fontFamily: font.id !== 'system' ? font.fontFamily.regular : undefined 
                          }
                        ]}
                      >
                        Aa
                      </ThemedText>
                      <ThemedText 
                        style={[
                          styles.fontCardText, 
                          { 
                            color: textSecondary,
                            fontFamily: font.id !== 'system' ? font.fontFamily.regular : undefined 
                          }
                        ]}
                      >
                        Sample text
                      </ThemedText>
                    </View>
                    
                    <View style={styles.fontCardInfo}>
                      <ThemedText style={[styles.fontCardName, { color: textColor }]}>
                        {font.displayName}
                      </ThemedText>
                      {isSelected && (
                        <View style={[styles.selectedIndicator, { backgroundColor: primaryColor }]}>
                          <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Font Tips */}
          <View style={styles.section}>
            <ThemedView style={[styles.tipsCard, { backgroundColor: cardBackgroundColor, borderColor }]}>
              <View style={styles.tipHeader}>
                <Ionicons name="bulb" size={20} color={primaryColor} />
                <ThemedText style={[styles.tipTitle, { color: textColor }]}>
                  Font Tips
                </ThemedText>
              </View>
              <ThemedText style={[styles.tipText, { color: textSecondary }]}>
                • Choose fonts that are easy to read on your device{'\n'}
                • Different fonts can enhance your gaming experience{'\n'}
                • System font adapts to your device&apos;s accessibility settings
              </ThemedText>
            </ThemedView>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedBackground>
  );
}const styles = StyleSheet.create({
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 16,
    marginBottom: 20,
    lineHeight: 22,
  },
  currentFontCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    minHeight: 140,
  },
  fontPreview: {
    alignItems: 'center',
    marginBottom: 16,
    minHeight: 80,
    justifyContent: 'center',
  },
  fontPreviewLarge: {
    fontSize: 42,
    fontWeight: '600',
    marginBottom: 8,
    lineHeight: 50,
    textAlign: 'center',
  },
  fontPreviewText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  fontInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fontName: {
    fontSize: 18,
    fontWeight: '600',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  activeBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  fontsGrid: {
    gap: 16,
  },
  fontCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  fontCardPreview: {
    alignItems: 'center',
    marginBottom: 12,
    minHeight: 60,
    justifyContent: 'center',
  },
  fontCardSample: {
    fontSize: 28,
    fontWeight: '600',
    marginBottom: 6,
    lineHeight: 34,
    textAlign: 'center',
  },
  fontCardText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 18,
  },
  fontCardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fontCardName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipsCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  tipText: {
    fontSize: 15,
    lineHeight: 22,
  },
});