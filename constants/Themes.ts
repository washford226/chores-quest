/**
 * ChoresQuest Theme System
 * Comprehensive theming with background images and color schemes
 */

export interface ThemeColors {
  // Text colors
  text: string;
  textSecondary: string;
  textMuted: string;
  
  // Background colors
  background: string;
  backgroundSecondary: string;
  backgroundCard: string;
  
  // UI colors
  primary: string;
  primaryDark: string;
  secondary: string;
  accent: string;
  
  // Status colors
  success: string;
  warning: string;
  error: string;
  info: string;
  
  // Border and separator colors
  border: string;
  borderLight: string;
  
  // Tab colors
  tint: string;
  icon: string;
  tabIconDefault: string;
  tabIconSelected: string;
  
  // Quest/Game specific colors
  xpGold: string;
  questBlue: string;
  choreGreen: string;
  rewardPurple: string;
}

export interface Theme {
  id: string;
  name: string;
  category: 'light' | 'dark';
  backgroundImage?: any; // require() path for local images
  backgroundImageUrl?: string; // for remote images
  description?: string;
  colors: ThemeColors;
}

// Base color palettes for light and dark themes
const lightBaseColors: ThemeColors = {
  text: '#2C3E50',
  textSecondary: '#7F8C8D',
  textMuted: '#BDC3C7',
  background: '#FFFFFF',
  backgroundSecondary: '#F8F9FA',
  backgroundCard: '#FFFFFF',
  primary: '#4A90E2',
  primaryDark: '#357ABD',
  secondary: '#ADB5BD',
  accent: '#20C997',
  success: '#28A745',
  warning: '#FFC107',
  error: '#DC3545',
  info: '#17A2B8',
  border: '#E1E5E9',
  borderLight: '#F1F3F4',
  tint: '#4A90E2',
  icon: '#6C757D',
  tabIconDefault: '#ADB5BD',
  tabIconSelected: '#4A90E2',
  xpGold: '#FFD700',
  questBlue: '#4A90E2',
  choreGreen: '#28A745',
  rewardPurple: '#8E44AD',
};

const darkBaseColors: ThemeColors = {
  text: '#ECEDEE',
  textSecondary: '#9BA1A6',
  textMuted: '#687076',
  background: '#151718',
  backgroundSecondary: '#1A1D1F',
  backgroundCard: '#212529',
  primary: '#4A90E2',
  primaryDark: '#357ABD',
  secondary: '#ADB5BD',
  accent: '#20C997',
  success: '#40E0D0',
  warning: '#F39C12',
  error: '#E74C3C',
  info: '#3498DB',
  border: '#495057',
  borderLight: '#343A40',
  tint: '#FFFFFF',
  icon: '#9BA1A6',
  tabIconDefault: '#9BA1A6',
  tabIconSelected: '#FFFFFF',
  xpGold: '#FFD700',
  questBlue: '#5DADE2',
  choreGreen: '#58D68D',
  rewardPurple: '#AF7AC5',
};

// Default themes (no background images)
export const defaultThemes: Theme[] = [
  {
    id: 'light-default',
    name: 'Classic Light',
    category: 'light',
    colors: lightBaseColors,
  },
  {
    id: 'dark-default',
    name: 'Classic Dark',
    category: 'dark',
    colors: darkBaseColors,
  },
];

// Themed backgrounds with custom color adjustments
export const backgroundThemes: Theme[] = [
  // Ocean theme - Deep blues and aqua tones like ocean depths and waves
  {
    id: 'ocean',
    name: 'Ocean Adventure',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Ocean.jpg'),
    description: 'Dive into adventure with calming ocean blues',
    colors: {
      text: '#0B2545', // Deep navy for text readability
      textSecondary: '#2E5984', // Ocean blue secondary
      textMuted: '#7FB3D3', // Light blue muted
      background: 'rgba(230, 245, 255, 0.95)', // Pale sky blue
      backgroundSecondary: '#E8F4FD', // Light ocean mist
      backgroundCard: 'rgba(255, 255, 255, 0.92)', // Clean white cards
      primary: '#0077BE', // Ocean blue
      primaryDark: '#004D7A', // Deep sea blue
      secondary: '#17A2B8', // Aqua accent
      accent: '#40E0D0', // Turquoise highlight
      success: '#20B2AA', // Light sea green
      warning: '#FF8C00', // Sunset orange
      error: '#DC143C', // Coral red
      info: '#87CEEB', // Sky blue
      border: '#B0C4DE', // Light steel blue
      borderLight: '#E0F6FF', // Very light blue
      tint: '#0077BE',
      icon: '#2E5984',
      tabIconDefault: '#7FB3D3',
      tabIconSelected: '#0077BE',
      xpGold: '#FFD700', // Golden sunlight
      questBlue: '#4169E1', // Royal blue
      choreGreen: '#2E8B57', // Sea green
      rewardPurple: '#9370DB', // Purple coral
    },
  },
  
  // Village theme - Warm earth tones like cobblestone, thatched roofs, and cozy cottages
  {
    id: 'village',
    name: 'Cozy Village',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Village.jpg'),
    description: 'Warm and welcoming village atmosphere',
    colors: {
      text: '#3E2723', // Rich brown like old wood
      textSecondary: '#5D4037', // Medium brown
      textMuted: '#8D6E63', // Light brown
      background: 'rgba(255, 248, 240, 0.95)', // Warm cream
      backgroundSecondary: '#FFF8DC', // Cornsilk
      backgroundCard: 'rgba(255, 250, 245, 0.92)', // Warm white
      primary: '#8B4513', // Saddle brown (timber/wood)
      primaryDark: '#654321', // Dark brown (old wood)
      secondary: '#CD853F', // Peru (clay roofs)
      accent: '#DEB887', // Burlywood (wheat fields)
      success: '#9ACD32', // Yellow green (gardens)
      warning: '#FF8C00', // Dark orange (sunset)
      error: '#CD5C5C', // Indian red (brick)
      info: '#87CEEB', // Sky blue
      border: '#D2B48C', // Tan (stone paths)
      borderLight: '#F5DEB3', // Wheat
      tint: '#8B4513',
      icon: '#5D4037',
      tabIconDefault: '#8D6E63',
      tabIconSelected: '#8B4513',
      xpGold: '#DAA520', // Goldenrod (market coins)
      questBlue: '#4682B4', // Steel blue (well water)
      choreGreen: '#228B22', // Forest green (herbs)
      rewardPurple: '#9370DB', // Medium orchid (flowers)
    },
  },
  
  // Fort theme - Stone grays, banner colors, and medieval heraldry
  {
    id: 'fort',
    name: 'Medieval Fort',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Fort.jpg'),
    description: 'Defend your household like a medieval fortress',
    colors: {
      text: '#2F2F2F', // Charcoal (iron armor)
      textSecondary: '#555555', // Dark gray
      textMuted: '#808080', // Gray
      background: 'rgba(248, 248, 250, 0.95)', // Light stone
      backgroundSecondary: '#F5F5F5', // Whitesmoke
      backgroundCard: 'rgba(255, 255, 255, 0.92)', // Clean stone
      primary: '#708090', // Slate gray (castle stone)
      primaryDark: '#2F4F4F', // Dark slate gray
      secondary: '#B8860B', // Dark goldenrod (banners)
      accent: '#CD853F', // Peru (shields)
      success: '#6B8E23', // Olive drab (victory banners)
      warning: '#B8860B', // Dark goldenrod (warning flags)
      error: '#A0522D', // Sienna (battle damage)
      info: '#4682B4', // Steel blue (moats)
      border: '#A9A9A9', // Dark gray (stone mortar)
      borderLight: '#D3D3D3', // Light gray
      tint: '#708090',
      icon: '#555555',
      tabIconDefault: '#808080',
      tabIconSelected: '#708090',
      xpGold: '#FFD700', // Gold (treasure)
      questBlue: '#483D8B', // Dark slate blue (royal banners)
      choreGreen: '#556B2F', // Dark olive green (forest beyond)
      rewardPurple: '#663399', // Rebecca purple (royal robes)
    },
  },
  
  // Forest theme - Rich greens, earth browns, and magical glimmers
  {
    id: 'forest',
    name: 'Enchanted Forest',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Forest.jpg'),
    description: 'Adventure awaits in the magical forest',
    colors: {
      text: '#1B4332', // Dark forest green
      textSecondary: '#2D5A3D', // Forest green
      textMuted: '#52796F', // Sage green
      background: 'rgba(240, 255, 240, 0.95)', // Honeydew (dappled sunlight)
      backgroundSecondary: '#F0FFF0', // Honeydew
      backgroundCard: 'rgba(248, 255, 248, 0.92)', // Mint cream
      primary: '#228B22', // Forest green (canopy)
      primaryDark: '#006400', // Dark green (deep woods)
      secondary: '#32CD32', // Lime green (new leaves)
      accent: '#90EE90', // Light green (fairy lights)
      success: '#00FF7F', // Spring green (growth)
      warning: '#FFD700', // Gold (sunbeams)
      error: '#8B4513', // Saddle brown (fallen logs)
      info: '#87CEEB', // Sky blue (glimpses of sky)
      border: '#6B8E23', // Olive drab (tree bark)
      borderLight: '#ADDFAD', // Light green
      tint: '#228B22',
      icon: '#2D5A3D',
      tabIconDefault: '#52796F',
      tabIconSelected: '#228B22',
      xpGold: '#FFD700', // Gold (magical essence)
      questBlue: '#4169E1', // Royal blue (magical aura)
      choreGreen: '#00FF00', // Lime (magic sparkles)
      rewardPurple: '#DA70D6', // Orchid (magical flowers)
    },
  },
  
  // Purple Forest theme (Dark) - Mystical purples, deep shadows, ethereal glows
  {
    id: 'purple-forest',
    name: 'Purple Forest',
    category: 'dark',
    backgroundImage: require('@/assets/images/themes/backgrounds/Purple_Forest.jpg'),
    description: 'Mysterious adventures in the enchanted purple woods',
    colors: {
      text: '#E6E6FA', // Lavender (ethereal text)
      textSecondary: '#DDA0DD', // Plum (mystical glow)
      textMuted: '#9370DB', // Medium orchid
      background: 'rgba(15, 10, 25, 0.95)', // Very dark purple
      backgroundSecondary: '#1A0D1F', // Dark purple
      backgroundCard: 'rgba(25, 15, 35, 0.92)', // Dark purple cards
      primary: '#8A2BE2', // Blue violet (magical energy)
      primaryDark: '#4B0082', // Indigo (deep magic)
      secondary: '#9370DB', // Medium orchid (fairy lights)
      accent: '#DA70D6', // Orchid (mystical highlights)
      success: '#9370DB', // Pale green (healing magic)
      warning: '#FFB6C1', // Light pink (warning runes)
      error: '#FF69B4', // Hot pink (danger magic)
      info: '#B19CD9', // Light purple (info magic)
      border: '#663399', // Rebecca purple
      borderLight: '#8A2BE2', // Blue violet
      tint: '#8A2BE2',
      icon: '#DDA0DD',
      tabIconDefault: '#9370DB',
      tabIconSelected: '#8A2BE2',
      xpGold: '#FFD700', // Gold (ancient magic)
      questBlue: '#6A5ACD', // Slate blue (quest magic)
      choreGreen: '#7FFFD4', // Aquamarine (nature magic)
      rewardPurple: '#EE82EE', // Violet (reward enchantments)
    },
  },

  // Port theme - Nautical blues, weathered wood, rope and sail colors
  {
    id: 'port',
    name: 'Seaside Port',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Port.jpg'),
    description: 'Set sail for adventure from the bustling port',
    colors: {
      text: '#1E3A5F', // Navy blue (deep sea)
      textSecondary: '#2F4F4F', // Dark slate gray (weathered wood)
      textMuted: '#708090', // Slate gray
      background: 'rgba(248, 252, 255, 0.95)', // Alice blue (morning mist)
      backgroundSecondary: '#F0F8FF', // Alice blue
      backgroundCard: 'rgba(245, 250, 255, 0.92)', // Light cyan
      primary: '#4682B4', // Steel blue (ship hulls)
      primaryDark: '#2F4F4F', // Dark slate gray (anchor chains)
      secondary: '#5F9EA0', // Cadet blue (sails)
      accent: '#87CEEB', // Sky blue (clear skies)
      success: '#20B2AA', // Light sea green (safe harbor)
      warning: '#FF8C00', // Dark orange (warning flags)
      error: '#DC143C', // Crimson (danger signals)
      info: '#1E90FF', // Dodger blue (information flags)
      border: '#B0C4DE', // Light steel blue (dock planks)
      borderLight: '#E0F6FF', // Light cyan
      tint: '#4682B4',
      icon: '#2F4F4F',
      tabIconDefault: '#708090',
      tabIconSelected: '#4682B4',
      xpGold: '#DAA520', // Goldenrod (treasure coins)
      questBlue: '#191970', // Midnight blue (deep ocean quests)
      choreGreen: '#2E8B57', // Sea green (kelp and seaweed)
      rewardPurple: '#9370DB', // Medium orchid (exotic goods)
    },
  },

  // Dungeon theme (Dark) - Stone grays, torch flames, ancient metals
  {
    id: 'dungeon',
    name: 'Dark Dungeon',
    category: 'dark',
    backgroundImage: require('@/assets/images/themes/backgrounds/Dungeon.jpg'),
    description: 'Brave the depths of the mysterious dungeon',
    colors: {
      text: '#F5DEB3', // Wheat (torch light on stone)
      textSecondary: '#D2B48C', // Tan (dim torchlight)
      textMuted: '#BC9A6A', // Darker tan
      background: 'rgba(10, 10, 8, 0.95)', // Very dark brown (deep shadows)
      backgroundSecondary: '#1C1C1A', // Very dark gray
      backgroundCard: 'rgba(20, 20, 15, 0.92)', // Dark olive (moss-covered stone)
      primary: '#8B4513', // Saddle brown (old wood/torches)
      primaryDark: '#654321', // Dark brown (burnt wood)
      secondary: '#CD853F', // Peru (rusty metal)
      accent: '#DAA520', // Goldenrod (treasure glint)
      success: '#6B8E23', // Olive drab (moss life)
      warning: '#FF8C00', // Dark orange (flame warning)
      error: '#A0522D', // Sienna (blood/rust stains)
      info: '#778899', // Light slate gray (stone info)
      border: '#696969', // Dim gray (stone edges)
      borderLight: '#808080', // Gray
      tint: '#8B4513',
      icon: '#D2B48C',
      tabIconDefault: '#BC9A6A',
      tabIconSelected: '#8B4513',
      xpGold: '#FFD700', // Gold (ancient treasure)
      questBlue: '#4682B4', // Steel blue (magical items)
      choreGreen: '#556B2F', // Dark olive green (dungeon moss)
      rewardPurple: '#9370DB', // Medium orchid (magical rewards)
    },
  },

  // Autumn Grove theme - Warm autumn colors, golden leaves, harvest tones
  {
    id: 'autumn-grove',
    name: 'Autumn Grove',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Autumn Grove.jpg'),
    description: 'Experience the warm colors of autumn harvest time',
    colors: {
      text: '#4A2C2A', // Dark brown (tree bark)
      textSecondary: '#6B4423', // Medium brown
      textMuted: '#8B6914', // Dark goldenrod
      background: 'rgba(255, 248, 240, 0.95)', // Cornsilk (golden sunlight)
      backgroundSecondary: '#FFF8DC', // Cornsilk
      backgroundCard: 'rgba(255, 250, 240, 0.92)', // Floral white
      primary: '#D2691E', // Chocolate (autumn leaves)
      primaryDark: '#A0522D', // Sienna (darker autumn)
      secondary: '#DAA520', // Goldenrod (golden leaves)
      accent: '#FF8C00', // Dark orange (bright autumn)
      success: '#228B22', // Forest green (evergreens)
      warning: '#FF4500', // Orange red (warning leaves)
      error: '#B22222', // Fire brick (danger)
      info: '#4169E1', // Royal blue (autumn sky)
      border: '#CD853F', // Peru (fallen leaves)
      borderLight: '#F4A460', // Sandy brown
      tint: '#D2691E',
      icon: '#6B4423',
      tabIconDefault: '#8B6914',
      tabIconSelected: '#D2691E',
      xpGold: '#FFD700', // Gold (autumn treasures)
      questBlue: '#4682B4', // Steel blue (crisp air)
      choreGreen: '#9ACD32', // Yellow green (harvest)
      rewardPurple: '#9370DB', // Medium orchid (autumn flowers)
    },
  },

  // Crystal Cavern theme - Crystalline blues, icy whites, magical gems
  {
    id: 'crystal-cavern',
    name: 'Crystal Cavern',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Crystal Cavern.jpg'),
    description: 'Discover magical crystals in the enchanted cavern',
    colors: {
      text: '#191970', // Midnight blue (deep crystal)
      textSecondary: '#4169E1', // Royal blue
      textMuted: '#6495ED', // Cornflower blue
      background: 'rgba(240, 248, 255, 0.95)', // Alice blue (crystal glow)
      backgroundSecondary: '#F0F8FF', // Alice blue
      backgroundCard: 'rgba(230, 245, 255, 0.92)', // Light cyan
      primary: '#0000CD', // Medium blue (sapphire)
      primaryDark: '#00008B', // Dark blue (deep sapphire)
      secondary: '#1E90FF', // Dodger blue (crystal light)
      accent: '#87CEFA', // Light sky blue (crystal shimmer)
      success: '#00CED1', // Dark turquoise (emerald crystals)
      warning: '#FFD700', // Gold (amber crystals)
      error: '#DC143C', // Crimson (ruby crystals)
      info: '#B0E0E6', // Powder blue (ice crystals)
      border: '#4682B4', // Steel blue (crystal edges)
      borderLight: '#B0C4DE', // Light steel blue
      tint: '#0000CD',
      icon: '#4169E1',
      tabIconDefault: '#6495ED',
      tabIconSelected: '#0000CD',
      xpGold: '#FFD700', // Gold (crystal treasure)
      questBlue: '#0000FF', // Blue (pure crystal magic)
      choreGreen: '#00FFFF', // Cyan (water crystals)
      rewardPurple: '#8A2BE2', // Blue violet (amethyst)
    },
  },

  // Desert theme - Sandy browns, sunset oranges, oasis blues
  {
    id: 'desert',
    name: 'Desert Oasis',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Desert.jpg'),
    description: 'Journey through the golden desert sands',
    colors: {
      text: '#4A2C2A', // Dark brown (desert rocks)
      textSecondary: '#8B4513', // Saddle brown
      textMuted: '#A0522D', // Sienna
      background: 'rgba(255, 250, 205, 0.95)', // Lemon chiffon (desert sun)
      backgroundSecondary: '#FFFACD', // Lemon chiffon
      backgroundCard: 'rgba(255, 248, 220, 0.92)', // Cornsilk
      primary: '#CD853F', // Peru (sand dunes)
      primaryDark: '#8B4513', // Saddle brown (rock formations)
      secondary: '#DAA520', // Goldenrod (desert gold)
      accent: '#FF8C00', // Dark orange (sunset)
      success: '#32CD32', // Lime green (oasis palms)
      warning: '#FF4500', // Orange red (desert heat)
      error: '#B22222', // Fire brick (danger)
      info: '#4169E1', // Royal blue (desert sky)
      border: '#D2B48C', // Tan (sand)
      borderLight: '#F5DEB3', // Wheat
      tint: '#CD853F',
      icon: '#8B4513',
      tabIconDefault: '#A0522D',
      tabIconSelected: '#CD853F',
      xpGold: '#FFD700', // Gold (desert treasures)
      questBlue: '#4682B4', // Steel blue (clear sky)
      choreGreen: '#228B22', // Forest green (oasis)
      rewardPurple: '#9370DB', // Medium orchid (desert flowers)
    },
  },

  // Shadow Valley theme (Dark) - Dark purples, shadowy grays, mysterious mists
  {
    id: 'shadow-valley',
    name: 'Shadow Valley',
    category: 'dark',
    backgroundImage: require('@/assets/images/themes/backgrounds/Shadow Valley.jpg'),
    description: 'Navigate the mysterious shadows of the hidden valley',
    colors: {
      text: '#C0C0C0', // Silver (moonlight)
      textSecondary: '#A9A9A9', // Dark gray
      textMuted: '#808080', // Gray
      background: 'rgba(8, 8, 12, 0.95)', // Very dark blue (deep shadows)
      backgroundSecondary: '#0F0F1A', // Very dark blue
      backgroundCard: 'rgba(15, 15, 20, 0.92)', // Dark slate
      primary: '#483D8B', // Dark slate blue (shadow magic)
      primaryDark: '#2F1B69', // Darker blue (deep shadows)
      secondary: '#6A5ACD', // Slate blue (mist)
      accent: '#9370DB', // Medium orchid (shadow flowers)
      success: '#228B22', // Forest green (hidden life)
      warning: '#DAA520', // Goldenrod (warning lights)
      error: '#DC143C', // Crimson (danger in shadows)
      info: '#4682B4', // Steel blue (mysterious knowledge)
      border: '#4B0082', // Indigo (shadow edges)
      borderLight: '#663399', // Rebecca purple
      tint: '#483D8B',
      icon: '#A9A9A9',
      tabIconDefault: '#808080',
      tabIconSelected: '#483D8B',
      xpGold: '#FFD700', // Gold (hidden treasures)
      questBlue: '#191970', // Midnight blue (shadow quests)
      choreGreen: '#2E8B57', // Sea green (valley plants)
      rewardPurple: '#8A2BE2', // Blue violet (shadow rewards)
    },
  },

  // Snowy Mountains theme - Cool blues, pure whites, icy crystals
  {
    id: 'snowy-mountains',
    name: 'Snowy Mountains',
    category: 'light',
    backgroundImage: require('@/assets/images/themes/backgrounds/Snowy Mountains.jpg'),
    description: 'Scale the majestic snow-capped mountain peaks',
    colors: {
      text: '#2F4F4F', // Dark slate gray (rocky peaks)
      textSecondary: '#4682B4', // Steel blue
      textMuted: '#708090', // Slate gray
      background: 'rgba(248, 248, 255, 0.95)', // Ghost white (fresh snow)
      backgroundSecondary: '#F8F8FF', // Ghost white
      backgroundCard: 'rgba(255, 255, 255, 0.92)', // Pure white (snow)
      primary: '#4169E1', // Royal blue (mountain sky)
      primaryDark: '#191970', // Midnight blue (deep sky)
      secondary: '#87CEEB', // Sky blue (clear mountain air)
      accent: '#B0E0E6', // Powder blue (snow sparkle)
      success: '#228B22', // Forest green (mountain pines)
      warning: '#FFD700', // Gold (sunlight on snow)
      error: '#DC143C', // Crimson (danger/avalanche)
      info: '#1E90FF', // Dodger blue (mountain info)
      border: '#B0C4DE', // Light steel blue (ice)
      borderLight: '#E6E6FA', // Lavender (snow shadows)
      tint: '#4169E1',
      icon: '#4682B4',
      tabIconDefault: '#708090',
      tabIconSelected: '#4169E1',
      xpGold: '#FFD700', // Gold (mountain treasures)
      questBlue: '#0000CD', // Medium blue (mountain quests)
      choreGreen: '#2E8B57', // Sea green (evergreen trees)
      rewardPurple: '#9370DB', // Medium orchid (mountain flowers)
    },
  },

  // Volcano theme (Dark) - Fiery reds, lava oranges, molten golds
  {
    id: 'volcano',
    name: 'Volcanic Forge',
    category: 'dark',
    backgroundImage: require('@/assets/images/themes/backgrounds/Volcano.jpg'),
    description: 'Harness the power of the molten volcanic forge',
    colors: {
      text: '#FFE4B5', // Moccasin (heat glow on text)
      textSecondary: '#DEB887', // Burlywood
      textMuted: '#CD853F', // Peru
      background: 'rgba(25, 5, 0, 0.95)', // Very dark red (volcanic ash)
      backgroundSecondary: '#1A0A00', // Dark brown
      backgroundCard: 'rgba(30, 10, 5, 0.92)', // Dark red brown
      primary: '#B22222', // Fire brick (lava)
      primaryDark: '#8B0000', // Dark red (deep lava)
      secondary: '#FF4500', // Orange red (hot lava)
      accent: '#FFD700', // Gold (molten metal)
      success: '#FF6347', // Tomato (controlled fire)
      warning: '#FF8C00', // Dark orange (heat warning)
      error: '#DC143C', // Crimson (danger)
      info: '#FF7F50', // Coral (volcanic info)
      border: '#A0522D', // Sienna (cooled lava)
      borderLight: '#CD853F', // Peru
      tint: '#B22222',
      icon: '#DEB887',
      tabIconDefault: '#CD853F',
      tabIconSelected: '#B22222',
      xpGold: '#FFD700', // Gold (forged treasures)
      questBlue: '#4169E1', // Royal blue (rare cool elements)
      choreGreen: '#32CD32', // Lime green (rare volcanic plants)
      rewardPurple: '#9370DB', // Medium orchid (volcanic gems)
    },
  },
];

// All themes combined
export const allThemes: Theme[] = [
  ...defaultThemes,
  ...backgroundThemes,
];

// Helper functions
export const getThemeById = (id: string): Theme | undefined => {
  return allThemes.find(theme => theme.id === id);
};

export const getLightThemes = (): Theme[] => {
  return allThemes.filter(theme => theme.category === 'light');
};

export const getDarkThemes = (): Theme[] => {
  return allThemes.filter(theme => theme.category === 'dark');
};

export const getFreeThemes = (): Theme[] => {
  return allThemes; // All themes are now free!
};

export const getPremiumThemes = (): Theme[] => {
  return []; // No premium themes - everything is free!
};

export const getDefaultTheme = (): Theme => {
  return defaultThemes[0]; // Classic Light
};