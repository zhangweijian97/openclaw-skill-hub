import fs from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'
import type { SkillFrontmatter } from './types.js'

export interface ParsedSkill {
  frontmatter: SkillFrontmatter
  content: string
  rawContent: string
}

export async function parseSkillMd(skillMdPath: string): Promise<ParsedSkill> {
  const raw = await fs.readFile(skillMdPath, 'utf-8')
  const { data, content } = matter(raw)

  return {
    frontmatter: data as SkillFrontmatter,
    content: content.trim(),
    rawContent: raw,
  }
}

export async function listSkillFiles(skillDir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(skillDir, { withFileTypes: true })
    return entries
      .filter((e) => e.isFile())
      .map((e) => e.name)
  } catch {
    return []
  }
}

export function getSkillMdPath(skillDir: string): string {
  return path.join(skillDir, 'SKILL.md')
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

export async function parseSkillFromDir(
  skillDir: string,
  source: 'builtin' | 'extension' | 'workspace' | 'extra',
  scope: 'global' | 'project',
  projectName?: string,
  projectPath?: string,
): Promise<any> {
  const skillMdPath = getSkillMdPath(skillDir)
  let skillMdExists = false
  try {
    await fs.access(skillMdPath)
    skillMdExists = true
  } catch {}

  if (!skillMdExists) {
    const files = await listSkillFiles(skillDir)
    if (files.length === 0) {
      return null
    }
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

  const files = await listSkillFiles(skillDir)

  let lastModified = new Date().toISOString()
  try {
    const stat = await fs.stat(skillMdExists ? skillMdPath : skillDir)
    lastModified = stat.mtime.toISOString()
  } catch {}

  const safeFrontmatter = sanitizeFrontmatter(frontmatter as Record<string, unknown>)
  const skillName = toSafeString((safeFrontmatter as any).name) || path.basename(skillDir)
  const description = toSafeString((safeFrontmatter as any).description)

  return {
    name: skillName,
    description,
    scope,
    source,
    path: skillDir,
    realPath: skillDir,
    projectName,
    projectPath,
    frontmatter: safeFrontmatter as any,
    content: toSafeString(rawContent || content),
    files,
    hasConflict: false,
    lastModified,
  }
}
