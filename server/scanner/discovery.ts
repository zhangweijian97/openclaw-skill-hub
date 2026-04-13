import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import crypto from 'crypto'
import { parseSkillMd, listSkillFiles, getSkillMdPath } from './parser.js'
import { resolveSymlink, identifySource } from './symlink.js'
import type { Skill, ConflictGroup, ScanResult, ScanPathReport, Source } from '../types.js'

const homedir = os.homedir()

function makeId(p: string): string {
  return crypto.createHash('md5').update(p).digest('hex').slice(0, 12)
}

function toSafeString(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (Array.isArray(v)) return v.map(toSafeString).join(', ')
  if (typeof v === 'object') {
    try {
      return JSON.stringify(v)
    } catch {
      return '[object]'
    }
  }
  return String(v)
}

function sanitizeFrontmatter(fm: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(fm)) {
    if (k === 'name' || k === 'description' || k === 'model' || k === 'effort' || k === 'context') {
      out[k] = toSafeString(v)
    } else {
      out[k] = v
    }
  }
  return out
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
  source: Source,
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

    const symlinkInfo = await resolveSymlink(entryPath)
    const realPath = symlinkInfo.realPath

    let isDir = false
    try {
      const stat = await fs.stat(realPath)
      isDir = stat.isDirectory()
    } catch {
      continue
    }

    if (!isDir) continue

    const skillMdPath = getSkillMdPath(realPath)
    let skillMdExists = false
    try {
      await fs.access(skillMdPath)
      skillMdExists = true
    } catch {}

    if (!skillMdExists) {
      const files = await listSkillFiles(realPath)
      if (files.length === 0) continue
    }

    let frontmatter = {}
    let content = ''
    let rawContent = ''

    if (skillMdExists) {
      try {
        const parsed = await parseSkillMd(skillMdPath)
        frontmatter = parsed.frontmatter
        content = parsed.content
        rawContent = parsed.rawContent
      } catch {}
    }

    const files = await listSkillFiles(realPath)
    const identifiedSource = symlinkInfo.isSymlink
      ? identifySource(realPath, homedir, source)
      : source

    let lastModified = new Date().toISOString()
    try {
      const stat = await fs.stat(skillMdExists ? skillMdPath : realPath)
      lastModified = stat.mtime.toISOString()
    } catch {}

    const safeFrontmatter = sanitizeFrontmatter(frontmatter as Record<string, unknown>)
    const skillName = toSafeString((safeFrontmatter as any).name) || entry.name
    const description = toSafeString((safeFrontmatter as any).description)

    skills.push({
      id: makeId(entryPath),
      name: skillName,
      description,
      source: identifiedSource,
      path: entryPath,
      realPath,
      symlinkTarget: symlinkInfo.isSymlink ? symlinkInfo.target : undefined,
      frontmatter: safeFrontmatter as any,
      content: toSafeString(rawContent || content),
      files,
      enabled: true,
      hasConflict: false,
      lastModified,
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

export async function fullScan(): Promise<ScanResult> {
  const start = Date.now()
  const allSkills: Skill[] = []
  const scannedPaths: ScanPathReport[] = []

  async function scanAndReport(
    label: string,
    dir: string,
    source: Source,
  ) {
    const exists = await dirExists(dir)
    if (!exists) {
      scannedPaths.push({ label, path: dir, exists: false, count: 0 })
      return []
    }
    try {
      const skills = await scanSkillDir(dir, source)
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

  // 1. Builtin skills: ~/.local/lib/node_modules/openclaw/skills/
  const builtinDir = path.join(homedir, '.local', 'lib', 'node_modules', 'openclaw', 'skills')
  allSkills.push(...(await scanAndReport('builtin', builtinDir, 'builtin')))

  // 2. Extension skills: ~/.openclaw/extensions/*/skills/
  const extensionsDir = path.join(homedir, '.openclaw', 'extensions')
  try {
    const entries = await fs.readdir(extensionsDir, { withFileTypes: true })
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const extSkillDir = path.join(extensionsDir, entry.name, 'skills')
      allSkills.push(...(await scanAndReport(`extension:${entry.name}`, extSkillDir, 'extension')))
    }
  } catch {}

  // 3. Workspace skills: ~/.openclaw/workspace/skills/
  const workspaceDir = path.join(homedir, '.openclaw', 'workspace', 'skills')
  allSkills.push(...(await scanAndReport('workspace', workspaceDir, 'workspace')))

  // Deduplicate by realPath (symlinks can point to the same skill from multiple roots)
  const seen = new Set<string>()
  const dedupedSkills: Skill[] = []
  for (const s of allSkills) {
    if (seen.has(s.realPath)) continue
    seen.add(s.realPath)
    dedupedSkills.push(s)
  }

  const conflicts = detectConflicts(dedupedSkills)

  const builtinCount = dedupedSkills.filter((s) => s.source === 'builtin').length
  const extensionCount = dedupedSkills.filter((s) => s.source === 'extension').length
  const workspaceCount = dedupedSkills.filter((s) => s.source === 'workspace').length

  return {
    skills: dedupedSkills,
    conflicts,
    stats: {
      total: dedupedSkills.length,
      builtin: builtinCount,
      extension: extensionCount,
      workspace: workspaceCount,
    },
    scannedPaths,
    durationMs: Date.now() - start,
  }
}
