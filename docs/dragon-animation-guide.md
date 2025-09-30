# Dragon Animation Creation Guide

## Option 1: AI + Simple Animation Tools

### Step 1: Generate Dragon Images with AI
Use ChatGPT, DALL-E, or similar to create dragon sprites:

**Prompts to try:**
- "Simple cute dragon pixel art sprite, idle pose, transparent background, 128x128px"
- "Friendly dragon mascot, flat design, happy expression, game character style"
- "Dragon pet breathing animation frames, cartoon style, 4 frames"

### Step 2: Convert to Animation
**Using Canva (Free):**
1. Upload your AI-generated dragon images
2. Use their animation templates
3. Create simple movements (floating, blinking, breathing)
4. Export as MP4, then convert to Lottie

**Using Adobe Express (Free):**
1. Import dragon images
2. Add simple motion effects
3. Export and convert to Lottie format

### Step 3: Lottie Conversion
- Use **lottie-react-native** online converters
- Or **After Effects** with Lottie plugin (if available)

## Option 2: Pre-built Character Creators

### Reallusion Character Creator (Free Version)
1. Create basic dragon-like character
2. Apply animations from their library
3. Export animation sequences

### VRoid Studio (Free)
1. While designed for humans, can be modified for creature-like characters
2. Has built-in animation tools
3. Export to standard formats

## Option 3: Template Modification

### LottieFiles Community
1. Search for existing dragon animations
2. Download and modify:
   - Change colors in After Effects or Lottie Editor
   - Adjust timing and scale
   - Combine multiple animations

### Recommended Search Terms:
- "dragon idle"
- "pet creature"
- "fantasy mascot"
- "breathing dragon"
- "cute monster"

## Quick Start: Emoji-Based Approach

For immediate implementation, create text-based animations:

```typescript
// Temporary solution using emoji sequences
const dragonFrames = {
  idle: ['🐉', '🐲'],
  happy: ['😊🐉', '😄🐲', '🤩🐉'],
  eating: ['🐉🍖', '😋🐲', '🐉'],
  sleeping: ['😴🐉', '💤🐲']
};
```

## Animation Requirements for ChoresQuest

You need these specific animations:
1. **Idle** (2-3 second loop): Gentle breathing/floating
2. **Happy** (1-2 seconds): Bouncing or spinning
3. **Sad** (2-3 seconds): Drooping or slow movement  
4. **Eating** (2 seconds): Chomping motion
5. **Being Petted** (1-2 seconds): Purring/content movement
6. **Playing** (2-3 seconds): Energetic bouncing
7. **Sleeping** (loop): Slow breathing with Z's

## File Structure Needed:
```
assets/
  animations/
    dragon/
      idle.json
      happy.json
      sad.json
      eating.json
      petted.json
      playing.json
      sleeping.json
```

## Backup Plan: Simple CSS Animations

If Lottie proves difficult, we can use CSS-style animations:
- Emoji with transform animations
- Simple scaling, rotation, translation
- Color changes for mood indication