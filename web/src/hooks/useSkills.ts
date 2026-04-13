import { useState, useCallback } from 'react'

export interface Skill {
  id: string
  name: string
  description: string
  source: 'builtin' | 'extension' | 'workspace' | 'unknown'
  path: string
  realPath: string
  frontmatter: Record<string, any>
  content: string
  files: string[]
  enabled: boolean
  hasConflict: boolean
  lastModified: string
}

export interface Stats {
  total: number
  builtin: number
  extension: number
  workspace: number
}

export interface ConflictGroup {
  name: string
  skills: Skill[]
}

export function useSkills() {
  const [allSkills, setAllSkills] = useState<Skill[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, builtin: 0, extension: 0, workspace: 0 })
  const [conflicts, setConflicts] = useState<ConflictGroup[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const scan = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/skills')
      if (!res.ok) throw new Error('Scan failed')
      const data = await res.json()
      setAllSkills(data.skills)
      setSkills(data.skills)
      setStats(data.stats)
      setConflicts(data.conflicts || [])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const filterSkills = useCallback(
    (opts: { source?: string; search?: string; conflictOnly?: boolean }) => {
      let filtered = [...allSkills]

      if (opts.source && opts.source !== 'all') {
        filtered = filtered.filter((s) => s.source === opts.source)
      }
      if (opts.conflictOnly) {
        filtered = filtered.filter((s) => s.hasConflict)
      }
      if (opts.search) {
        const q = opts.search.toLowerCase()
        filtered = filtered.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q),
        )
      }

      setSkills(filtered)
    },
    [allSkills],
  )

  return { allSkills, skills, stats, conflicts, loading, error, scan, filterSkills }
}
