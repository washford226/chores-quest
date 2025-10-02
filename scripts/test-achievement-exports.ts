/**
 * Test script to verify all achievement system exports work correctly
 */
import {
    // Templates
    ACHIEVEMENT_TEMPLATES,
    // Core engine
    AchievementEngine
} from '../lib/achievements';

console.log('✅ All achievement system exports imported successfully!');

// Test basic template access
console.log(`📊 Loaded ${ACHIEVEMENT_TEMPLATES.length} achievement templates`);
console.log(`🎯 Categories: ${[...new Set(ACHIEVEMENT_TEMPLATES.map(t => t.category))].join(', ')}`);
console.log(`🏆 Types: ${[...new Set(ACHIEVEMENT_TEMPLATES.map(t => t.type))].join(', ')}`);

// Test engine instantiation
const engine = new AchievementEngine();
console.log('🔧 Achievement engine instantiated successfully');

console.log('\n🎉 Achievement system is ready to use!');