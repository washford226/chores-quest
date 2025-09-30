# ChoresQuest Theme System Implementation Guide

## 🎨 Overview
Your comprehensive theming system is now ready! This system supports:
- **20-50+ themes** with room for expansion
- **Background images** for immersive experiences  
- **Light/Dark categorization** for optimal text readability
- **Premium theme** support for monetization
- **Persistent theme selection** across app sessions
- **Color-coordinated UI** elements per theme

## 📁 File Structure Created

```
constants/
├── Themes.ts                    # Theme definitions and configurations
├── Colors.ts                    # Original color system (kept for compatibility)

contexts/
├── ThemeContext.tsx            # Theme management and persistence

components/
├── ThemeBackground.tsx         # Full-screen background with overlay
├── ThemePicker.tsx            # Theme selection interface
├── ThemedTextNew.tsx          # Enhanced text component
├── ThemedViewNew.tsx          # Enhanced view component

assets/images/themes/
├── backgrounds/               # Full-size theme images (ocean.jpg, village.jpg, etc.)
├── previews/                 # Optional smaller preview images
└── README.md                 # Image guidelines and specs
```

## 🚀 Quick Start

### 1. Add Your Theme Images
Place your 7+ background images in `assets/images/themes/backgrounds/`:
- `ocean.jpg` - Ocean Adventure theme
- `village.jpg` - Cozy Village theme  
- `fort.jpg` - Medieval Fort theme
- `forest.jpg` - Enchanted Forest theme
- `dark-forest.jpg` - Dark Forest theme
- Add your other themes...

**Image Requirements:**
- Resolution: 1080x1920 (9:16) or higher
- Format: JPG/PNG
- Size: < 500KB (optimized)

### 2. Update Theme Definitions
Edit `constants/Themes.ts` to add your new themes:

```typescript
// Add new themes to backgroundThemes array
{
  id: 'your-new-theme',
  name: 'Your Theme Name',
  category: 'light', // or 'dark'
  backgroundImage: require('@/assets/images/themes/backgrounds/your-image.jpg'),
  description: 'Theme description',
  premium: false, // or true for premium themes
  colors: {
    ...lightBaseColors, // or darkBaseColors
    primary: '#YourColor',
    accent: '#YourAccent',
    // Customize other colors...
  },
}
```

### 3. Enable Theming in Components

#### Using ThemedBackground (Full Screen)
```tsx
import { ThemedBackground } from '@/components/ThemedBackground';

export default function YourScreen() {
  return (
    <ThemedBackground overlay={true} overlayOpacity={0.1}>
      {/* Your content */}
    </ThemedBackground>
  );
}
```

#### Using Enhanced Components
```tsx
import { ThemedText } from '@/components/ThemedTextNew';
import { ThemedView } from '@/components/ThemedViewNew';
import { useTheme, useThemeColor } from '@/contexts/ThemeContext';

export default function YourComponent() {
  const { currentTheme } = useTheme();
  const primaryColor = useThemeColor('primary');

  return (
    <ThemedView themeColor="backgroundCard">
      <ThemedText type="title">Themed Title</ThemedText>
      <ThemedText themeColor="primary">Colored Text</ThemedText>
    </ThemedView>
  );
}
```

## 🎯 Integration Steps for Existing Screens

### 1. Update Your Main Screens
Replace screen backgrounds with `ThemedBackground`:

```tsx
// Before
<View style={{ flex: 1, backgroundColor: '#fff' }}>
  
// After  
<ThemedBackground>
```

### 2. Update Text Components
Replace static colors with themed colors:

```tsx
// Before
<Text style={{ color: '#000' }}>

// After
<ThemedText type="default">
// or
<ThemedText themeColor="textSecondary">
```

### 3. Update View Components
Use themed background colors:

```tsx
// Before
<View style={{ backgroundColor: '#f0f0f0' }}>

// After
<ThemedView themeColor="backgroundSecondary">
```

## 🎨 Available Theme Colors

Each theme includes these color properties:
- `text`, `textSecondary`, `textMuted` - Text colors
- `background`, `backgroundSecondary`, `backgroundCard` - Backgrounds
- `primary`, `primaryDark`, `secondary`, `accent` - Brand colors
- `success`, `warning`, `error`, `info` - Status colors
- `border`, `borderLight` - Borders and separators
- `xpGold`, `questBlue`, `choreGreen`, `rewardPurple` - Game-specific colors

## 📱 Theme Picker Integration

The `ThemePicker` component is ready to use! You can:

1. **Add to Settings Screen** (already created at `app/(tabs)/theme-settings.tsx`)
2. **Add to Modal** - Use in a modal overlay
3. **Add to Profile Screen** - Let users customize their experience

```tsx
import { ThemePicker } from '@/components/ThemePicker';

// In a modal
<Modal visible={showThemePicker}>
  <ThemePicker onClose={() => setShowThemePicker(false)} />
</Modal>
```

## 💎 Premium Theme Features

For premium themes, the system:
- Shows a diamond icon
- Displays upgrade prompt when selected
- Can be filtered in theme picker
- Integrates with your subscription system

To integrate premium checks:
```tsx
// In ThemePicker.tsx, update handleThemeSelect function
if (theme.premium && !userHasPremium) {
  // Show upgrade prompt
}
```

## 🔧 Customization Options

### Adding New Themes
1. Add image to backgrounds folder
2. Create theme definition in `Themes.ts`
3. Test theme switching
4. Update preview images (optional)

### Modifying Colors
Each theme has a complete color palette. Customize:
- Brand colors (primary, secondary, accent)
- Game colors (xpGold, questBlue, etc.)
- Background transparency levels
- Border and text colors

### Advanced Features
- **Dynamic status bar** - Automatically adjusts based on theme
- **Background overlays** - Customizable opacity and gradients  
- **Theme categories** - Filter by light/dark/free/premium
- **Persistent selection** - Saves user's choice locally

## 🚀 Next Steps

1. **Add your theme images** to the backgrounds folder
2. **Test the theme picker** using the demo screen at `/theme-settings`
3. **Integrate ThemedBackground** into your main screens
4. **Update existing components** to use themed colors
5. **Set up premium theme logic** if using paid themes
6. **Add theme selection** to user onboarding

## 💡 Tips for Success

- Start with 5-10 themes, expand based on user feedback
- Test themes on both light and dark system settings
- Use consistent color schemes within theme categories
- Optimize images for mobile performance
- Consider seasonal or event-based themes
- Monitor which themes are most popular

Your theme system is production-ready and scales to 50+ themes! 🎉