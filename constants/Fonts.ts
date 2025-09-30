/**
 * ChoresQuest Font System
 * Multiple font options for user customization
 */

export interface FontConfig {
  id: string;
  name: string;
  displayName: string;
  description: string;
  fontFamily: {
    regular: string;
    medium: string;
    semiBold: string;
    bold: string;
  };
  preview: string; // Text to show in font picker
}

// Available font configurations
export const availableFonts: FontConfig[] = [
  {
    id: 'system',
    name: 'System Default',
    displayName: 'System',
    description: 'Clean and readable system font',
    fontFamily: {
      regular: 'System',
      medium: 'System',
      semiBold: 'System',
      bold: 'System',
    },
    preview: 'The quick brown fox jumps',
  },
  {
    id: 'roboto',
    name: 'Roboto',
    displayName: 'Roboto',
    description: 'Modern and friendly Google font',
    fontFamily: {
      regular: 'Roboto-Regular',
      medium: 'Roboto-Medium',
      semiBold: 'Roboto-SemiBold',
      bold: 'Roboto-Bold',
    },
    preview: 'Complete your quests!',
  },
  {
    id: 'opensans',
    name: 'Open Sans',
    displayName: 'Open Sans',
    description: 'Highly readable and versatile font',
    fontFamily: {
      regular: 'OpenSans-Regular',
      medium: 'OpenSans-Medium',
      semiBold: 'OpenSans-SemiBold',
      bold: 'OpenSans-Bold',
    },
    preview: 'Join your guild today!',
  },
  {
    id: 'lato',
    name: 'Lato',
    displayName: 'Lato',
    description: 'Elegant and professional appearance',
    fontFamily: {
      regular: 'Lato-Regular',
      medium: 'Lato-Regular', // No medium weight available
      semiBold: 'Lato-Bold',   // Use bold for semibold
      bold: 'Lato-Bold',
    },
    preview: 'Earn points and rewards!',
  },
  {
    id: 'nunito',
    name: 'Nunito',
    displayName: 'Nunito',
    description: 'Rounded and friendly design',
    fontFamily: {
      regular: 'Nunito-Regular',
      medium: 'Nunito-Medium',
      semiBold: 'Nunito-SemiBold',
      bold: 'Nunito-Bold',
    },
    preview: 'Level up your home!',
  },
  {
    id: 'spacemono',
    name: 'Space Mono',
    displayName: 'Space Mono',
    description: 'Monospace font perfect for coding themes',
    fontFamily: {
      regular: 'SpaceMono',
      medium: 'SpaceMono',
      semiBold: 'SpaceMono',
      bold: 'SpaceMono',
    },
    preview: 'Adventure awaits you!',
  },
  {
    id: 'dancingscript',
    name: 'Dancing Script',
    displayName: 'Dancing Script',
    description: 'Elegant and playful handwriting style',
    fontFamily: {
      regular: 'DancingScript-Regular',
      medium: 'DancingScript-Medium',
      semiBold: 'DancingScript-SemiBold',
      bold: 'DancingScript-Bold',
    },
    preview: 'Magical quest adventures!',
  },
  {
    id: 'medievalsharp',
    name: 'Medieval Sharp',
    displayName: 'Medieval Sharp',
    description: 'Medieval fantasy style for epic quests',
    fontFamily: {
      regular: 'MedievalSharp-Regular',
      medium: 'MedievalSharp-Regular',
      semiBold: 'MedievalSharp-Regular',
      bold: 'MedievalSharp-Regular',
    },
    preview: 'Ye Olde Quest Tavern',
  },
  {
    id: 'metamorphous',
    name: 'Metamorphous',
    displayName: 'Metamorphous',
    description: 'Gothic and mysterious atmosphere',
    fontFamily: {
      regular: 'Metamorphous-Regular',
      medium: 'Metamorphous-Regular',
      semiBold: 'Metamorphous-Regular',
      bold: 'Metamorphous-Regular',
    },
    preview: 'Dark dungeon mysteries',
  },
  {
    id: 'righteous',
    name: 'Righteous',
    displayName: 'Righteous',
    description: 'Bold and heroic display font',
    fontFamily: {
      regular: 'Righteous-Regular',
      medium: 'Righteous-Regular',
      semiBold: 'Righteous-Regular',
      bold: 'Righteous-Regular',
    },
    preview: 'HERO OF THE REALM',
  },
];

// Default font
export const defaultFont = availableFonts[0]; // System Default

// Helper functions
export const getFontById = (id: string): FontConfig => {
  return availableFonts.find(font => font.id === id) || defaultFont;
};

export const getFontFamily = (fontId: string, weight: 'regular' | 'medium' | 'semiBold' | 'bold' = 'regular'): string => {
  const font = getFontById(fontId);
  return font.fontFamily[weight];
};