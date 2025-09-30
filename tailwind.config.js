/** @type {import('tailwindcss').Config} */
module.exports = {
  // Tell Tailwind to scan these files for class usage
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./constants/**/*.{js,jsx,ts,tsx}",
  ],
  
  // Define screen breakpoints for responsive design
  theme: {
    extend: {
      // ChoresQuest custom colors from your theme system
      colors: {
        // Quest-specific colors
        'xp-gold': '#FFD700',
        'quest-blue': '#5DADE2', 
        'chore-green': '#58D68D',
        'reward-purple': '#AF7AC5',
        
        // Primary brand colors
        'quest-primary': {
          50: '#E3F2FD',
          100: '#BBDEFB', 
          200: '#90CAF9',
          300: '#64B5F6',
          400: '#42A5F5',
          500: '#2196F3', // Your primary blue
          600: '#1E88E5',
          700: '#1976D2',
          800: '#1565C0',
          900: '#0D47A1',
        },
        
        // Success/completion colors
        'quest-success': {
          50: '#E8F5E8',
          100: '#C8E6C9',
          200: '#A5D6A7', 
          300: '#81C784',
          400: '#66BB6A',
          500: '#58D68D', // Your chore green
          600: '#43A047',
          700: '#388E3C',
          800: '#2E7D32',
          900: '#1B5E20',
        },
        
        // XP/reward colors
        'quest-gold': {
          50: '#FFFDE7',
          100: '#FFF9C4',
          200: '#FFF59D',
          300: '#FFF176', 
          400: '#FFEE58',
          500: '#FFD700', // Your XP gold
          600: '#FFC107',
          700: '#FFB300',
          800: '#FFA000',
          900: '#FF8F00',
        },
        
        // Dark theme colors
        'quest-dark': {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B', // Your dark backgrounds
          900: '#0F172A',
        }
      },
      
      // Custom font families (we'll map your fonts here)
      fontFamily: {
        'medieval': ['Medieval Sharp', 'serif'],
        'adventure': ['Righteous', 'sans-serif'],
        'magic': ['Metamorphous', 'serif'],
      },
      
      // Animation durations
      animation: {
        'bounce-slow': 'bounce 2s infinite',
        'pulse-slow': 'pulse 3s infinite',
        'fade-in': 'fadeIn 0.5s ease-in',
      }
    },
  },
  plugins: [],
};