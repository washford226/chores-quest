import {
  allThemes,
  getDarkThemes,
  getLightThemes,
  Theme
} from '@/constants/Themes';
import { useTheme } from '@/contexts/ThemeContext';
import { useUnlockedThemeIds } from '@/lib/queries/levelRewards';
import { useUserStore } from '@/lib/store';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Alert,
  Dimensions,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');
const cardWidth = (screenWidth - 60) / 2; // 2 cards per row with margins

interface ThemePickerProps {
  onClose?: () => void;
}

export const ThemePicker: React.FC<ThemePickerProps> = ({ onClose }) => {
  const { currentTheme, setTheme } = useTheme();
  const { activeProfile } = useUserStore();
  const unlockedThemeIds = useUnlockedThemeIds(activeProfile?.id);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'light' | 'dark'>('all');
  const [isChangingTheme, setIsChangingTheme] = useState(false);

  const getThemesByCategory = (): Theme[] => {
    switch (selectedCategory) {
      case 'light':
        return getLightThemes();
      case 'dark':
        return getDarkThemes();
      default:
        return allThemes;
    }
  };

  const handleThemeSelect = async (theme: Theme) => {
    if (isChangingTheme) return; // Prevent double-taps
    
    if (theme.id === currentTheme.id) return;

    // Check if theme is unlocked
    const isUnlocked = unlockedThemeIds.includes(theme.id);
    if (!isUnlocked) {
      Alert.alert(
        'Theme Locked 🔒',
        'This theme will be unlocked as you level up! Keep completing chores to unlock new themes and avatars.',
        [{ text: 'OK' }]
      );
      return;
    }

    setIsChangingTheme(true);
    try {
      await setTheme(theme.id);
      // Add a small delay to allow the UI to stabilize
      await new Promise(resolve => setTimeout(resolve, 100));
      // Don't auto-close when used in theme settings screen
      // onClose?.(); // Removed this line
    } catch (error) {
      Alert.alert('Error', 'Failed to apply theme. Please try again.');
    } finally {
      setIsChangingTheme(false);
    }
  };

  const renderThemeCard = (theme: Theme) => {
    const isSelected = theme.id === currentTheme.id;
    const isUnlocked = unlockedThemeIds.includes(theme.id);
    const cardStyle = [
      styles.themeCard,
      isSelected && styles.selectedCard,
      !isUnlocked && styles.lockedCard,
    ];

    const ThemeCardContent = () => (
      <View style={styles.cardContent} className="p-4">
        <View style={styles.cardHeader} className="mb-2">
          <Text style={[styles.themeName, { color: theme.colors.text }]} className="text-lg font-bold">
            {theme.name}
          </Text>
          {!isUnlocked && (
            <View className="bg-gray-800 bg-opacity-80 px-2 py-1 rounded-full">
              <Ionicons name="lock-closed" size={14} color="#ffffff" />
            </View>
          )}
        </View>
        
        {theme.description && (
          <Text style={[styles.themeDescription, { color: theme.colors.textSecondary }]} className="text-sm mb-3 opacity-80">
            {theme.description}
          </Text>
        )}
        
        <View style={styles.colorPreview} className="flex-row items-center mb-3">
          <View style={[styles.colorSwatch, { backgroundColor: theme.colors.primary }]} className="w-4 h-4 rounded-full mr-2 border border-white shadow-sm" />
          <View style={[styles.colorSwatch, { backgroundColor: theme.colors.accent }]} className="w-4 h-4 rounded-full mr-2 border border-white shadow-sm" />
          <View style={[styles.colorSwatch, { backgroundColor: theme.colors.success }]} className="w-4 h-4 rounded-full mr-2 border border-white shadow-sm" />
          <View style={[styles.colorSwatch, { backgroundColor: theme.colors.xpGold }]} className="w-4 h-4 rounded-full border border-white shadow-sm" />
        </View>
        
        {isSelected && (
          <View style={styles.selectedBadge} className="flex-row items-center bg-green-100 px-3 py-1 rounded-full self-start">
            <Ionicons name="checkmark-circle" size={16} color="#28A745" />
            <Text style={styles.selectedText} className="text-green-700 text-xs font-medium ml-1">Active</Text>
          </View>
        )}
        
        {!isUnlocked && (
          <View style={styles.lockedBadge} className="flex-row items-center bg-gray-800 bg-opacity-80 px-3 py-1 rounded-full self-start">
            <Ionicons name="lock-closed" size={14} color="#ffffff" />
            <Text style={styles.lockedText} className="text-white text-xs font-medium ml-1">Locked</Text>
          </View>
        )}
      </View>
    );

    if (theme.backgroundImage) {
      return (
        <TouchableOpacity
          key={theme.id}
          style={cardStyle}
          className={`mb-4 rounded-2xl overflow-hidden shadow-lg ${isSelected ? 'border-4 border-green-400' : ''}`}
          onPress={() => handleThemeSelect(theme)}
          disabled={isChangingTheme}
        >
          <ImageBackground
            source={theme.backgroundImage}
            style={styles.backgroundImage}
            imageStyle={styles.backgroundImageStyle}
          >
            <LinearGradient
              colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.7)']}
              style={styles.gradient}
            >
              <ThemeCardContent />
            </LinearGradient>
          </ImageBackground>
        </TouchableOpacity>
      );
    } else {
      return (
        <TouchableOpacity
          key={theme.id}
          style={[cardStyle, { backgroundColor: theme.colors.backgroundCard }]}
          className={`mb-4 rounded-2xl overflow-hidden shadow-lg ${isSelected ? 'border-4 border-green-400' : 'border border-gray-200'}`}
          onPress={() => handleThemeSelect(theme)}
          disabled={isChangingTheme}
        >
          <ThemeCardContent />
        </TouchableOpacity>
      );
    }
  };

  const categories = [
    { id: 'all', label: 'All Themes', icon: 'apps' },
    { id: 'light', label: 'Light', icon: 'sunny' },
    { id: 'dark', label: 'Dark', icon: 'moon' },
  ] as const;

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.colors.background }]} className="flex-1">
      <View style={[styles.header, { borderBottomColor: currentTheme.colors.border }]} className="flex-row justify-between items-center px-5 py-4 border-b">
        <Text style={[styles.title, { color: currentTheme.colors.text }]} className="text-2xl font-bold">
          Choose Your Theme
        </Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeButton} className="p-2 rounded-full bg-gray-100 bg-opacity-20">
            <Ionicons name="close" size={24} color={currentTheme.colors.text} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContainer}
        className="max-h-20"
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryButton,
              selectedCategory === category.id && [
                styles.selectedCategoryButton,
                { backgroundColor: currentTheme.colors.primary }
              ]
            ]}
            className={`flex-row items-center px-5 py-3 mr-3 rounded-full ${
              selectedCategory === category.id 
                ? 'shadow-md' 
                : 'bg-gray-100 bg-opacity-10'
            }`}
            onPress={() => setSelectedCategory(category.id)}
          >
            <Ionicons 
              name={category.icon as any} 
              size={22} 
              color={
                selectedCategory === category.id 
                  ? '#FFFFFF' 
                  : currentTheme.colors.textSecondary
              } 
              className="mr-2"
            />
            <Text 
              style={[
                styles.categoryText,
                selectedCategory === category.id 
                  ? styles.selectedCategoryText
                  : { color: currentTheme.colors.textSecondary }
              ]}
              className={`font-semibold text-base ${
                selectedCategory === category.id ? 'text-white' : ''
              }`}
            >
              {category.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.themesScroll} showsVerticalScrollIndicator={false} className="flex-1 px-4">
        <View style={styles.themesGrid} className="flex-row flex-wrap justify-between pb-8">
          {getThemesByCategory().map(renderThemeCard)}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 8,
  },
  categoryScroll: {
    maxHeight: 70,
  },
  categoryContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginRight: 12,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.05)',
    minHeight: 44,
  },
  selectedCategoryButton: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  categoryText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
  },
  selectedCategoryText: {
    color: '#FFFFFF',
  },
  themesScroll: {
    flex: 1,
  },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  themeCard: {
    width: cardWidth,
    height: 200,
    marginRight: 20,
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  selectedCard: {
    borderWidth: 3,
    borderColor: '#28A745',
  },
  lockedCard: {
    opacity: 0.6,
  },
  backgroundImage: {
    flex: 1,
  },
  backgroundImageStyle: {
    borderRadius: 12,
  },
  gradient: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  cardContent: {
    padding: 12,
    flex: 1,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  themeName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  themeDescription: {
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  colorPreview: {
    flexDirection: 'row',
    marginTop: 8,
  },
  colorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 6,
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  selectedText: {
    color: '#28A745',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  lockedBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  lockedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 4,
  },
});

export default ThemePicker;