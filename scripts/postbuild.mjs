#!/usr/bin/env node

/**
 * Post-Build Script
 * Rewrites .ts extensions to .js in compiled JavaScript files
 * 
 * This is necessary because:
 * 1. TypeScript source files use .ts extensions (convention)
 * 2. TypeScript compiler keeps these extensions in output
 * 3. Node.js ESM requires .js extensions at runtime
 */

import { readdir, readFile, writeFile } from 'fs/promises';
import { join, extname } from 'path';

async function processFile(filePath) {
  const content = await readFile(filePath, 'utf8');
  
  // Replace .ts extensions with .js in imports/exports
  // Matches: from './path.ts' or from "../path.ts" or from "@/path.ts"
  const updated = content
    .replace(/from\s+['"]([^'"]+)\.ts['"]/g, 'from \'$1.js\'')
    .replace(/import\s+['"]([^'"]+)\.ts['"]/g, 'import \'$1.js\'')
    .replace(/export\s+\*\s+from\s+['"]([^'"]+)\.ts['"]/g, 'export * from \'$1.js\'');
  
  if (content !== updated) {
    await writeFile(filePath, updated, 'utf8');
    return true;
  }
  return false;
}

async function processDirectory(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  let count = 0;
  
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    
    if (entry.isDirectory()) {
      count += await processDirectory(fullPath);
    } else if (entry.isFile() && extname(entry.name) === '.js') {
      const changed = await processFile(fullPath);
      if (changed) {
        count++;
      }
    }
  }
  
  return count;
}

async function main() {
  console.log('Post-build: Rewriting .ts to .js in import paths...');
  
  const distDir = './dist';
  const count = await processDirectory(distDir);
  
  console.log(`✓ Updated ${count} file(s)`);
}

main().catch(err => {
  console.error('Post-build failed:', err);
  process.exit(1);
});
