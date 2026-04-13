import type { FastifyInstance } from 'fastify'
import os from 'os'
import { fullScan } from './scanner.js'
import type { ScanResult } from './types.js'

let cachedResult: ScanResult | null = null

export function getCachedResult(): ScanResult | null {
  return cachedResult
}

export async function skillRoutes(app: FastifyInstance) {
  // Trigger full scan
  app.get('/api/scan', async () => {
    cachedResult = await fullScan()
    return cachedResult
  })

  // Get all skills (with optional filters)
  app.get<{
    Querystring: { source?: string; search?: string }
  }>('/api/skills', async (req) => {
    if (!cachedResult) {
      cachedResult = await fullScan()
    }

    let skills = [...cachedResult.skills]
    const { source, search } = req.query

    if (source && source !== 'all') {
      skills = skills.filter((s) => s.source === source)
    }
    if (search) {
      const q = search.toLowerCase()
      skills = skills.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q),
      )
    }

    return { skills, stats: cachedResult.stats }
  })

  // Get single skill detail
  app.get<{ Params: { id: string } }>('/api/skills/:id', async (req, reply) => {
    if (!cachedResult) {
      cachedResult = await fullScan()
    }
    const skill = cachedResult.skills.find((s) => s.id === req.params.id)
    if (!skill) {
      return reply.status(404).send({ error: 'Skill not found' })
    }
    return skill
  })

  // Update skill content
  app.put<{ Params: { id: string }; Body: { content: string } }>(
    '/api/skills/:id',
    async (req, reply) => {
      if (!cachedResult) {
        cachedResult = await fullScan()
      }
      const skill = cachedResult.skills.find((s) => s.id === req.params.id)
      if (!skill) {
        return reply.status(404).send({ error: 'Skill not found' })
      }

      const { content } = req.body
      const skillMdPath = `${skill.realPath}/SKILL.md`

      try {
        await import('fs/promises').then((fs) =>
          fs.writeFile(skillMdPath, content, 'utf-8'),
        )

        // Invalidate cache so next request gets fresh data
        cachedResult = null

        return { success: true }
      } catch (e: any) {
        return reply.status(500).send({ error: e?.message || 'Failed to save skill' })
      }
    },
  )

  // Get conflicts
  app.get('/api/conflicts', async () => {
    if (!cachedResult) {
      cachedResult = await fullScan()
    }
    return cachedResult.conflicts
  })

  // Get stats
  app.get('/api/stats', async () => {
    if (!cachedResult) {
      cachedResult = await fullScan()
    }
    return cachedResult.stats
  })

  // Diagnostic endpoint
  app.get('/api/debug', async () => {
    if (!cachedResult) {
      cachedResult = await fullScan()
    }
    return {
      version: '0.1.0',
      node: process.version,
      platform: process.platform,
      cwd: process.cwd(),
      homedir: os.homedir(),
      env: {
        SKILL_HUB_EXTRA_PATHS: process.env.SKILL_HUB_EXTRA_PATHS || null,
        PORT: process.env.PORT || null,
      },
      scan: {
        durationMs: cachedResult.durationMs,
        totalSkills: cachedResult.stats.total,
        scannedPaths: cachedResult.scannedPaths,
      },
      stats: cachedResult.stats,
    }
  })
}

export function invalidateCache() {
  cachedResult = null
}
