#!/usr/bin/env node

import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const serverPath = join(__dirname, '../dist/server/index.js')

// Check if dist exists, if not run build first
import { existsSync } from 'fs'
if (!existsSync(serverPath)) {
  console.log('⚙️  First run: building project...')
  const { execSync } = await import('child_process')
  try {
    execSync('npm run build', { stdio: 'inherit', cwd: join(__dirname, '..') })
  } catch (e) {
    console.error('❌ Build failed. Please run "npm run build" manually.')
    process.exit(1)
  }
}

// Start server
import(serverPath)
