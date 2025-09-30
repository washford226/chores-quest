/**
 * FontPicker Component
 * Allows users to select and preview different fonts
 */

import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { availableFonts, FontConfig } from '@/constants/Fonts';
import { useFontContext } from '@/contexts/FontContext';
import { useThemeColor } from '@/hooks/useThemeColor';

interface FontPickerProps {
  onClose?: () => void;
}

export const FontPicker: React.FC<FontPickerProps> = ({ onClose }) => {
  const { currentFont, setFont } = useFontContext();
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'background');
  const tintColor = useThemeColor({}, 'tint');

  const handleFontSelect = (font: FontConfig) => {
    setFont(font.id);
  };

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: cardBackground }]}>
        <ThemedText type="title" style={styles.headerTitle}>
          ✍️ Choose Your Font
        </ThemedText>
        <ThemedText style={styles.headerSubtitle}>
          Personalize your reading experience
        </ThemedText>
        {onClose && (
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            accessibilityLabel="Close font picker"
          >
            <Ionicons name="close" size={24} color={tintColor} />
          </TouchableOpacity>
        )}
      </View>

      {/* Font Options */}
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {availableFonts.map((font) => (
          <TouchableOpacity
            key={font.id}
            style={[
              styles.fontOption,
              { backgroundColor: cardBackground },
              currentFont.id === font.id && {
                borderColor: tintColor,
                borderWidth: 2,
              },
            ]}
            onPress={() => handleFontSelect(font)}
            accessibilityLabel={`Select ${font.displayName} font`}
          >
            <View style={styles.fontInfo}>
              <View style={styles.fontHeader}>
                <ThemedText type="defaultSemiBold" style={styles.fontName}>
                  {font.displayName}
                </ThemedText>
                {currentFont.id === font.id && (
                  <Ionicons name="checkmark-circle" size={20} color={tintColor} />
                )}
              </View>
              
              <ThemedText style={styles.fontDescription}>
                {font.description}
              </ThemedText>
              
              {/* Font Preview */}
              <View style={styles.previewContainer}>
                <ThemedText 
                  style={[
                    styles.previewText,
                    { 
                      fontFamily: font.id !== 'system' ? font.fontFamily.regular : undefined 
                    }
                  ]}
                >
                  {font.preview}
                </ThemedText>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Current Selection Info */}
      <View style={[styles.footer, { backgroundColor: cardBackground }]}>
        <ThemedText type="defaultSemiBold">
          Current Font: {currentFont.displayName}
        </ThemedText>
        <ThemedText style={styles.footerDescription}>
          {currentFont.description}
        </ThemedText>
      </View>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    position: 'relative',
  },
  headerTitle: {
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    textAlign: 'center',
    opacity: 0.7,
  },
  closeButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  fontOption: {
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  fontInfo: {
    padding: 16,
  },
  fontHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  fontName: {
    flex: 1,
  },
  fontDescription: {
    opacity: 0.7,
    marginBottom: 12,
    fontSize: 14,
  },
  previewContainer: {
    marginTop: 8,
    padding: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 8,
  },
  previewText: {
    fontSize: 16,
    lineHeight: 24,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  footerDescription: {
    opacity: 0.7,
    fontSize: 14,
    marginTop: 4,
  },
});