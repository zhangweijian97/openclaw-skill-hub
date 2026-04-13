import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import crypto from 'crypto'
import { parseSkillFromDir } from './parser.js'
import type { Skill, Project, ConflictGroup, ScanResult, ScanPathReport } from './types.js'

const homedir = os.homedir()

function makeId(p: string): string {
  return crypto.createHash('md5').update(p).digest('hex').slice(0, 12)
}

async function dirExists(p: string): Promise<boolean> {
  try {
    const s = await fs.stat(p)
    return s.isDirectory()
  } catch {
    return false
  }
}

async function scanSkillDir(
  skillDir: string,
  source: 'builtin' | 'extension' | 'workspace' | 'extra',
  scope: 'global' | 'project',
  projectName?: string,
  projectPath?: string,
): Promise<Skill[]> {
  const skills: Skill[] = []

  let entries: Awaited<ReturnType<typeof fs.readdir>>
  try {
    entries = await fs.readdir(skillDir, { withFileTypes: true })
  } catch {
    return skills
  }

  for (const entry of entries) {
    const entryPath = path.join(skillDir, entry.name)

    let isDir = false
    try {
      const stat = await fs.stat(entryPath)
      isDir = stat.isDirectory()
    } catch {
      continue
    }

    if (!isDir) continue

    const skillData = await parseSkillFromDir(
      entryPath,
      source,
      scope,
      projectName,
      projectPath,
    )

    if (!skillData) continue

    skills.push({
      id: makeId(entryPath),
      ...skillData,
    })
  }

  return skills
}

function detectConflicts(skills: Skill[]): ConflictGroup[] {
  const byName = new Map<string, Skill[]>()
  for (const skill of skills) {
    const existing = byName.get(skill.name) || []
    existing.push(skill)
    byName.set(skill.name, existing)
  }

  const conflicts: ConflictGroup[] = []
  for (const [name, group] of byName) {
    if (group.length > 1) {
      group.forEach((s) => (s.hasConflict = true))
      conflicts.push({ name, skills: group })
    }
  }
  return conflicts
}

function parseExtraPaths(): string[] {
  const raw = process.env.SKILL_HUB_EXTRA_PATHS
  if (!raw) return []
  return raw
    .split(/[:,]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (p.startsWith('~') ? path.join(homedir, p.slice(1)) : p))
}

export async function fullScan(): Promise<ScanResult> {
  const start = Date.now()
  const allSkills: Skill[] = []
  const scannedPaths: ScanPathReport[] = []

  async function scanAndReport(
    label: string,
    dir: string,
    source: 'builtin' | 'extension' | 'workspace' | 'extra',
    scope: 'global' | 'project',
    projectName?: string,
    projectPath?: string,
  ) {
    const exists = await dirExists(dir)
    if (!exists) {
      scannedPaths.push({ label, path: dir, exists: false, count: 0 })
      return []
    }
    try {
      const skills = await scanSkillDir(dir, source, scope, projectName, projectPath)
      scannedPaths.push({ label, path: dir, exists: true, count: skills.length })
      return skills
    } catch (e: any) {
      scannedPaths.push({
        label,
        path: dir,
        exists: true,
        count: 0,
        error: e?.message || String(e),
      })
      return []
    }
  }

  // 1. Built-in skills: ~/.local/lib/node_modules/openclaw/skills/
  const builtinSkillsPath = path.join(homedir, '.local', 'lib', 'node_modules', 'openclaw', 'skills')
  allSkills.push(
    ...(await scanAndReport('builtin:openclaw', builtinSkillsPath, 'builtin', 'global')),
  )

  // 2. Extension skills: ~/.openclaw/extensions/*/skills/
  const extensionsDir = path.join(homedir, '.openclaw', 'extensions')
  try {
    const extensionEntries = await fs.readdir(extensionsDir, { withFileTypes: true })
    for (const entry of extensionEntries) {
      if (!entry.isDirectory()) continue
      const extensionSkillsPath = path.join(extensionsDir, entry.name, 'skills')
      allSkills.push(
        ...(await scanAndReport(
          `extension:${entry.name}`,
          extensionSkillsPath,
          'extension',
          'global',
        )),
      )
    }
  } catch (e: any) {
    scannedPaths.push({
      label: 'extensions',
      path: extensionsDir,
      exists: false,
      count: 0,
      error: e?.message || String(e),
    })
  }

  // 3. Workspace skills: ~/.openclaw/workspace/skills/
  const workspaceSkillsPath = path.join(homedir, '.openclaw', 'workspace', 'skills')
  allSkills.push(
    ...(await scanAndReport('workspace:default', workspaceSkillsPath, 'workspace', 'global')),
  )

  // 4. Extra paths from SKILL_HUB_EXTRA_PATHS
  for (const extra of parseExtraPaths()) {
    allSkills.push(
      ...(await scanAndReport(`extra:${path.basename(extra)}`, extra, 'extra', 'global')),
    )
  }

  // Deduplicate by realPath
  const seen = new Set<string>()
  const dedupedSkills: Skill[] = []
  for (const s of allSkills) {
    if (seen.has(s.realPath)) continue
    seen.add(s.realPath)
    dedupedSkills.push(s)
  }

  const conflicts = detectConflicts(dedupedSkills)

  const bySource: Record<string, number> = {}
  for (const s of dedupedSkills) {
    bySource[s.source] = (bySource[s.source] || 0) + 1
  }

  return {
    skills: dedupedSkills,
    projects: [], // OpenClaw doesn't have project-scoped skills like Claude Code
    conflicts,
    stats: {
      total: dedupedSkills.length,
      builtin: dedupedSkills.filter((s) => s.source === 'builtin').length,
      extension: dedupedSkills.filter((s) => s.source === 'extension').length,
      workspace: dedupedSkills.filter((s) => s.source === 'workspace').length,
      bySource,
    },
    scannedPaths,
    durationMs: Date.now() - start,
  }
}
