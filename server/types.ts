export interface SkillFrontmatter {
  name?: string
  description?: string
  'allowed-tools'?: string
  model?: string
  effort?: string
  'user-invocable'?: boolean
  'disable-model-invocation'?: boolean
  context?: string
  paths?: string[]
  shell?: string
  'argument-hint'?: string
}

export type Source = 'builtin' | 'extension' | 'workspace'

export interface Skill {
  id: string
  name: string
  description: string
  source: Source
  path: string
  realPath: string
  symlinkTarget?: string
  frontmatter: SkillFrontmatter
  content: string
  files: string[]
  enabled: boolean
  hasConflict: boolean
  lastModified: string
}

export interface ConflictGroup {
  name: string
  skills: Skill[]
}

export interface ScanPathReport {
  label: string
  path: string
  exists: boolean
  count: number
  error?: string
}

export interface ScanResult {
  skills: Skill[]
  conflicts: ConflictGroup[]
  stats: {
    total: number
    builtin: number
    extension: number
    workspace: number
  }
  scannedPaths: ScanPathReport[]
  durationMs: number
}
