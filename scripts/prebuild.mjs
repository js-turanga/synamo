#!/usr/bin/env node

/**
 * Pre-Build Script
 * Temporarily removes .ts extensions from imports for TypeScript compilation
 * 
 * The .ts extensions will be restored after build by postbuild.mjs
 */

import { readdir, readFile, writeFile, mkdir } from 'fs/promises';
import { join, extname, dirname } from 'path';
import { existsSync } from 'fs';

async function processFile(filePath, targetPath) {
  const content = await readFile(filePath, 'utf8');
  
  // Remove .ts extensions from imports/exports
  const updated = content
    .replace(/from\s+['"]([^'"]+)\.ts['"]/g, 'from \'$1\'')
    .replace(/import\s+['"]([^'"]+)\.ts['"]/g, 'import \'$1\'')
    .replace(/export\s+\*\s+from\s+['"]([^'"]+)\.ts['"]/g, 'export * from \'$1\'');
  
  // Ensure target directory exists
  const targetDir = dirname(targetPath);
  if (!existsSync(targetDir)) {
    await mkdir(targetDir, { recursive: true });
  }
  
  await writeFile(targetPath, updated, 'utf8');
}

async function processDirectory(sourceDir, targetDir) {
  const entries = await readdir(sourceDir, { withFileTypes: true });
  
  for (const entry of entries) {
    const sourcePath = join(sourceDir, entry.name);
    const targetPath = join(targetDir, entry.name);
    
    if (entry.isDirectory()) {
      if (!existsSync(targetPath)) {
        await mkdir(targetPath, { recursive: true });
      }
      await processDirectory(sourcePath, targetPath);
    } else if (entry.isFile() && extname(entry.name) === '.ts') {
      await processFile(sourcePath, targetPath);
    }
  }
}

async function main() {
  console.log('Pre-build: Creating temporary build files...');
  
  const sourceDir = './src';
  const buildDir = './.build';
  
  // Create .build directory
  if (!existsSync(buildDir)) {
    await mkdir(buildDir, { recursive: true });
  }
  
  await processDirectory(sourceDir, buildDir);
  
  console.log('✓ Build files created in .build/');
}

main().catch(err => {
  console.error('Pre-build failed:', err);
  process.exit(1);
});
