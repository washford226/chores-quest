/**
 * Script to remove all current_level references from TypeScript files
 * Run this after dropping the current_level column from the database
 */

import { readFileSync, writeFileSync } from 'fs';

const filesToUpdate = [
  '__tests__/store.test.ts',
];

function removeCurrentLevelReferences(filePath: string) {
  console.log(`Processing ${filePath}...`);
  
  let content = readFileSync(filePath, 'utf-8');
  
  // Remove current_level lines (with proper comma handling)
  content = content.replace(/,?\s*current_level:\s*\d+,?\s*/g, '');
  
  // Clean up double commas
  content = content.replace(/,\s*,/g, ',');
  
  // Clean up trailing commas before closing braces
  content = content.replace(/,(\s*})/g, '$1');
  
  writeFileSync(filePath, content);
  console.log(`✅ Updated ${filePath}`);
}

// Update all files
filesToUpdate.forEach(removeCurrentLevelReferences);

console.log('🎉 Finished removing current_level references!');