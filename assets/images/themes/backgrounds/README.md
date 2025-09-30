# ChoresQuest Theme Images

## Background Images
Place your theme background images in this folder with the following naming convention:

### Current Themes
- `ocean.jpg` - Ocean Adventure theme
- `village.jpg` - Cozy Village theme  
- `fort.jpg` - Medieval Fort theme
- `forest.jpg` - Enchanted Forest theme
- `dark-forest.jpg` - Dark Forest theme (premium)

### Recommended Image Specifications
- **Resolution:** 1080x1920 (9:16 aspect ratio) or higher
- **Format:** JPG or PNG
- **Size:** Optimized for mobile (< 500KB recommended)
- **Quality:** High resolution but web-optimized

### Future Theme Ideas
Consider these themes for expansion:
- Desert/Arabian
- Space/Galaxy
- Underwater
- Snowy Mountain
- Tropical Island
- Steampunk City
- Magic Castle
- Pirate Ship
- Jungle Temple
- Cyberpunk City

## Preview Images (Optional)
The `previews/` folder can contain smaller preview versions of your backgrounds for faster loading in the theme picker grid.

## Adding New Themes
1. Add your image to this folder
2. Update `constants/Themes.ts` to include the new theme configuration
3. Update the require() path in the theme definition
4. Test the theme in the app

## Image Optimization Tips
- Use tools like TinyPNG or similar to optimize file sizes
- Consider different resolutions for different device densities
- Test images on both light and dark theme categories to ensure readability